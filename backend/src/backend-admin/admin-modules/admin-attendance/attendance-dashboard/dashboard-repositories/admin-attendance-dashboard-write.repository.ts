// RESPONSIBILITY: Transactional TENANT_DB writes for staff attendance records, audit_logs, and events_outbox (Rules 22, 30, 50, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepository -> TENANT_DB (FOR UPDATE row locking).

import { Injectable } from '@nestjs/common';

import { IsNull, type EntityManager } from 'typeorm';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { ATTENDANCE_AUDIT_ENTITY } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-constants/admin-attendance-dashboard.constants';
import { AttendanceNotFoundException } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-exceptions/admin-attendance-dashboard.exceptions';
import {
  AttendanceRecordEntity,
  AttendanceSubjectType,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-repositories/attendance-record.entity';

import type { AttendanceAuditEventInput } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-types/admin-attendance-dashboard.types';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository executing strictly inside caller-owned UnitOfWork transaction. */
@Injectable()
export class AdminAttendanceDashboardWriteRepository {
  /** Locks one active STAFF attendance row FOR UPDATE scoped strictly to `(gymId, recordId)`. */
  async lockActiveStaffById(
    manager: EntityManager,
    gymId: string,
    recordId: string,
  ): Promise<AttendanceRecordEntity | null> {
    return manager.getRepository(AttendanceRecordEntity).findOne({
      where: { id: recordId, gymId, subjectType: AttendanceSubjectType.STAFF, deletedAt: IsNull() },
      lock: { mode: 'pessimistic_write' },
    });
  }

  /** Inserts one staff attendance record and returns its generated UUID. */
  async insertRecord(
    manager: EntityManager,
    values: QueryDeepPartialEntity<AttendanceRecordEntity>,
  ): Promise<string> {
    const res = await manager.getRepository(AttendanceRecordEntity).insert(values);
    return String(res.identifiers[0]?.id ?? '');
  }

  /** Updates an existing staff attendance record scoped strictly by `(id, gymId, STAFF)`. */
  async updateRecord(
    manager: EntityManager,
    gymId: string,
    recordId: string,
    values: QueryDeepPartialEntity<AttendanceRecordEntity>,
  ): Promise<void> {
    const res = await manager
      .getRepository(AttendanceRecordEntity)
      .update({ id: recordId, gymId, subjectType: AttendanceSubjectType.STAFF, deletedAt: IsNull() }, values);
    if (!res.affected) throw new AttendanceNotFoundException();
  }

  /** Appends immutable outbox event + redacted audit log atomically inside the transaction. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: AttendanceAuditEventInput,
  ): Promise<void> {
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: input.branchId,
      aggregateId: input.aggregateId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: input.eventPayload as QueryDeepPartialEntity<Record<string, unknown>>,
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
      actorRole: input.actorRole,
      action: input.eventName,
      entityType: ATTENDANCE_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
