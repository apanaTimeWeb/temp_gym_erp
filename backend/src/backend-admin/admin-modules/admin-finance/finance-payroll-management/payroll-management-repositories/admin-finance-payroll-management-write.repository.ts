// RESPONSIBILITY: Transactional TENANT_DB writes for payrolls, events_outbox, and audit_logs (zero sibling table writes — Rules 0A.2, 8A.1, 30, 50, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { PAYROLL_AUDIT_ENTITY } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-constants/admin-finance-payroll-management.constants';
import { PayrollEntity } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-repositories/payroll.entity';

import type { PayrollAuditEventInput } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-types/admin-finance-payroll-management.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository operating strictly inside caller-owned UnitOfWork transaction. */
@Injectable()
export class AdminFinancePayrollManagementWriteRepository {
  /** Locks one active payroll row FOR UPDATE strictly scoped to `(gymId, payrollId)`. */
  async lockActiveById(
    manager: EntityManager,
    gymId: string,
    payrollId: string,
  ): Promise<PayrollEntity | null> {
    return manager.getRepository(PayrollEntity).findOne({
      where: { id: payrollId, gymId },
      lock: { mode: 'pessimistic_write' },
    });
  }

  /** Inserts one payroll row inside the active transaction and returns its UUID. */
  async insertPayroll(
    manager: EntityManager,
    values: QueryDeepPartialEntity<PayrollEntity>,
  ): Promise<string> {
    const res = await manager.getRepository(PayrollEntity).insert(values);
    return String(res.identifiers[0]?.id ?? '');
  }

  /** Updates an existing payroll row strictly by `(id, gymId)`. */
  async updatePayroll(
    manager: EntityManager,
    gymId: string,
    payrollId: string,
    values: QueryDeepPartialEntity<PayrollEntity>,
  ): Promise<void> {
    await manager.getRepository(PayrollEntity).update({ id: payrollId, gymId }, values);
  }

  /** Appends immutable outbox event + redacted audit log atomically inside caller transaction. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: PayrollAuditEventInput,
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
      entityType: PAYROLL_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
