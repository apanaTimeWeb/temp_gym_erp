// RESPONSIBILITY: Atomic TENANT_DB writes for attendance check-in/out with durable events_outbox & redacted audit_logs (Rules 8A.1, 29, 30, 99).
// FLOW: Orchestrator -> UnitOfWork(TENANT_DB) -> WriteRepository -> attendance_records + events_outbox + audit_logs.

import { Injectable } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TRAINER_ATTENDANCE_AUDIT_ENTITY } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-constants/trainer-operations-trainer-attendance.constants';

import type {
  CreateAttendanceInsertInput,
  RawAttendanceRecordRow,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-types/trainer-operations-trainer-attendance.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

function extractReturningRows<T>(result: unknown): T[] {
  if (Array.isArray(result)) {
    if (Array.isArray(result[0])) return result[0] as T[];
    return result as T[];
  }
  return [];
}

/** Write repository owning parameterized mutations on TENANT_DB.attendance_records (owned DDL stays in admin-attendance). */
@Injectable()
export class TrainerAttendanceWriteRepository {
  /** Inserts a new attendance row and returns the persisted core columns. */
  async insertAttendanceRecord(
    manager: EntityManager,
    input: CreateAttendanceInsertInput,
  ): Promise<RawAttendanceRecordRow> {
    const rows = (await manager.query(
      `INSERT INTO "attendance_records" (
         "gym_id", "branch_id", "subject_type", "subject_id", "attendance_date",
         "status", "check_in_at", "check_out_at", "check_in_method",
         "trainer_id", "staff_role_label", "admin_notes"
       )
       VALUES (
         $1::uuid, $2::uuid, $3::attend_subject_type_enum, $4::uuid, $5::date,
         'PRESENT'::attend_status_enum, $6::timestamptz, $7::timestamptz, $8::attend_checkin_method_enum,
         $9::uuid, $10, $11
       )
       RETURNING "id", "subject_type"::text AS "subject_type", "subject_id", "attendance_date",
                 "status"::text AS "status", "check_in_at", "check_out_at",
                 "check_in_method"::text AS "check_in_method", "admin_notes"`,
      [
        input.gymId,
        input.branchId,
        input.subjectType,
        input.subjectId,
        input.attendanceDate,
        input.checkInAt.toISOString(),
        input.checkOutAt ? input.checkOutAt.toISOString() : null,
        input.checkInMethod,
        input.trainerId,
        input.staffRoleLabel,
        input.adminNotes,
      ],
    )) as RawAttendanceRecordRow[];
    const inserted = rows[0];
    if (!inserted) throw new Error('Attendance insert did not return a row.');
    return { ...inserted, member_name: null, member_phone: null, staff_name: null, staff_phone: null };
  }

  /** Conditionally checks out an open staff attendance row; returns null on 0-row conflict/absence. */
  async checkOutOpenStaffRecord(
    manager: EntityManager,
    gymId: string,
    recordId: string,
    staffId: string,
    checkOutAt: Date,
  ): Promise<{ id: string; check_out_at: Date } | null> {
    const raw = await manager.query(
      `UPDATE "attendance_records"
       SET "check_out_at" = $4::timestamptz, "updated_at" = now()
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid
         AND "subject_type" = 'STAFF'::attend_subject_type_enum
         AND "subject_id" = $3::uuid
         AND "check_out_at" IS NULL AND "deleted_at" IS NULL
       RETURNING "id", "check_out_at"`,
      [recordId, gymId, staffId, checkOutAt.toISOString()],
    );
    const updated = extractReturningRows<{ id: string; check_out_at: Date }>(raw);
    return updated[0] ?? null;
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
      entityType: TRAINER_ATTENDANCE_AUDIT_ENTITY,
      entityId: input.entityId,
      oldValue: null,
      newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
