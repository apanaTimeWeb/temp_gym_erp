// RESPONSIBILITY: Transactional TENANT_DB writes for attendance_records, events_outbox & audit_logs inside UnitOfWork (Rules 8A.1, 30, 39A, 41, 50).
// FLOW: OrchestratorService (UnitOfWork EntityManager) -> WriteRepository -> scoped TENANT_DB INSERT/UPDATE RETURNING + outbox/audit.
import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import {
  ATTENDANCE_AUDIT_ENTITY,
  type DbAttendanceStatus,
  type DbCheckInMethod,
  type DbSessionType,
  type DbSubjectType,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-constants/manager-attendance-tracking.constants';

import type {
  AttendanceAuditEventInput,
  LockedAttendanceRow,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-types/manager-attendance-tracking.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

export interface InsertAttendanceInput {
  readonly gymId: string;
  readonly branchId: string;
  readonly subjectType: DbSubjectType;
  readonly subjectId: string;
  readonly attendanceDate: string;
  readonly status: DbAttendanceStatus;
  readonly checkInAt: Date | null;
  readonly sessionType: DbSessionType | null;
  readonly checkInMethod: DbCheckInMethod;
  readonly trainerId: string | null;
  readonly staffRoleLabel: string | null;
  readonly adminNotes: string | null;
}

@Injectable()
export class ManagerAttendanceTrackingWriteRepository {
  async lockRecordById(manager: EntityManager, gymId: string, branchId: string, id: string): Promise<LockedAttendanceRow | null> {
    const raw: unknown = await manager.query(
      `SELECT "id", "branch_id", "subject_type", "subject_id", "attendance_date"::text AS "attendance_date", "status", "check_in_at", "check_out_at"
       FROM "attendance_records"
       WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "id" = $3::uuid AND "deleted_at" IS NULL
       FOR UPDATE`,
      [gymId, branchId, id],
    );
    return extractReturningRows<LockedAttendanceRow>(raw)[0] ?? null;
  }

  async insertRecord(manager: EntityManager, input: InsertAttendanceInput): Promise<string> {
    const raw: unknown = await manager.query(
      `INSERT INTO "attendance_records" (
         "gym_id", "branch_id", "subject_type", "subject_id", "attendance_date",
         "status", "check_in_at", "session_type", "check_in_method", "trainer_id",
         "staff_role_label", "admin_notes"
       ) VALUES (
         $1::uuid, $2::uuid, $3::"attend_subject_type_enum", $4::uuid, $5::date,
         $6::"attend_status_enum", $7::timestamptz, $8::"attend_session_type_enum", $9::"attend_checkin_method_enum", $10::uuid,
         $11::varchar, $12::varchar
       ) RETURNING "id"`,
      [
        input.gymId, input.branchId, input.subjectType, input.subjectId, input.attendanceDate,
        input.status, input.checkInAt, input.sessionType, input.checkInMethod, input.trainerId,
        input.staffRoleLabel, input.adminNotes,
      ],
    );
    return extractReturningRows<{ id: string }>(raw)[0]?.id ?? '';
  }

  async checkOutRecordById(manager: EntityManager, gymId: string, branchId: string, id: string): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "attendance_records"
       SET "check_out_at" = GREATEST(COALESCE("check_in_at", now()), now()), "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "id" = $3::uuid AND "deleted_at" IS NULL AND "check_out_at" IS NULL
       RETURNING "id"`,
      [gymId, branchId, id],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  async recordEventAndAudit(manager: EntityManager, input: AttendanceAuditEventInput): Promise<void> {
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(), eventName: input.eventName, eventVersion: 1,
      gymId: input.gymId, branchId: input.branchId, aggregateId: input.aggregateId,
      correlationId: input.correlationId, occurredAt: new Date(),
      payload: input.eventPayload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING, attempts: 0, publishedAt: null, lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outbox);
    const audit: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId, branchId: input.branchId, actorId: input.actorId, actorRole: input.actorRole,
      action: input.eventName, entityType: ATTENDANCE_AUDIT_ENTITY, entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId, ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
