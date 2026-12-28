// RESPONSIBILITY: Atomic TENANT_DB writes for MEMBER attendance create/checkout with events_outbox & redacted audit_logs (Rules 8A.1, 29, 30, 99).
// FLOW: Orchestrator -> UnitOfWork(TENANT_DB) -> WriteRepository -> attendance_records + events_outbox + audit_logs.

import { Injectable } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { MEMBER_ATTENDANCE_AUDIT_ENTITY } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-constants/trainer-operations-member-attendance.constants';

import type {
  InsertMemberAttendanceInput,
  RawMemberAttendanceRecordRow,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-types/trainer-operations-member-attendance.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

function extractReturningRows<T>(result: unknown): T[] {
  if (Array.isArray(result)) {
    return Array.isArray(result[0]) ? (result[0] as T[]) : (result as T[]);
  }
  return [];
}

/** Write repository performing scoped mutations on admin-owned TENANT_DB.attendance_records. */
@Injectable()
export class MemberAttendanceWriteRepository {
  /** Inserts a MEMBER attendance row with optional session_type and returns persisted core columns. */
  async insertMemberAttendance(manager: EntityManager, input: InsertMemberAttendanceInput): Promise<RawMemberAttendanceRecordRow> {
    const rows = (await manager.query(
      `INSERT INTO "attendance_records" (
         "gym_id", "branch_id", "subject_type", "subject_id", "attendance_date",
         "status", "check_in_at", "check_out_at", "session_type", "check_in_method",
         "trainer_id", "admin_notes"
       )
       VALUES (
         $1::uuid, $2::uuid, 'MEMBER'::attend_subject_type_enum, $3::uuid, $4::date,
         'PRESENT'::attend_status_enum, $5::timestamptz, $6::timestamptz, $7::attend_session_type_enum, $8::attend_checkin_method_enum,
         $9::uuid, $10
       )
       RETURNING "id", "subject_id", "attendance_date", "status"::text AS "status",
                 "check_in_at", "check_out_at", "session_type"::text AS "session_type",
                 "check_in_method"::text AS "check_in_method", "admin_notes"`,
      [
        input.gymId,
        input.branchId,
        input.memberId,
        input.attendanceDate,
        input.checkInAt.toISOString(),
        input.checkOutAt ? input.checkOutAt.toISOString() : null,
        input.sessionType,
        input.checkInMethod,
        input.trainerId,
        input.adminNotes,
      ],
    )) as RawMemberAttendanceRecordRow[];
    const inserted = rows[0];
    if (!inserted) throw new Error('Member attendance insert did not return a row.');
    return { ...inserted, member_name: null, member_phone: null };
  }

  /** Conditionally checks out an open MEMBER attendance row; returns null on 0-row conflict/absence. */
  async checkOutMemberRecord(
    manager: EntityManager,
    gymId: string,
    recordId: string,
    checkOutAt: Date,
  ): Promise<{ id: string; check_out_at: Date } | null> {
    const raw = await manager.query(
      `UPDATE "attendance_records"
       SET "check_out_at" = $3::timestamptz, "updated_at" = now()
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid
         AND "subject_type" = 'MEMBER'::attend_subject_type_enum
         AND "check_out_at" IS NULL AND "deleted_at" IS NULL
       RETURNING "id", "check_out_at"`,
      [recordId, gymId, checkOutAt.toISOString()],
    );
    return extractReturningRows<{ id: string; check_out_at: Date }>(raw)[0] ?? null;
  }

  /** Appends durable 8-field outbox event and redacted audit log entry inside active TX. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: {
      eventName: string;
      entityId: string;
      gymId: string;
      branchId: string;
      actorId: string;
      correlationId: string;
      payload: Record<string, unknown>;
    },
  ): Promise<void> {
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: input.branchId,
      aggregateId: input.entityId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outbox);
    const audit: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: input.branchId,
      actorId: input.actorId,
      actorRole: UserRole.TRAINER,
      action: input.eventName,
      entityType: MEMBER_ATTENDANCE_AUDIT_ENTITY,
      entityId: input.entityId,
      oldValue: null,
      newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
