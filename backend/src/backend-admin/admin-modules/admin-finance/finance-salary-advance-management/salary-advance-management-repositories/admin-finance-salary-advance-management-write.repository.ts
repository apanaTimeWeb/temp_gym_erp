// RESPONSIBILITY: Transactional TENANT_DB writes for salary_advances, events_outbox, and audit_logs (zero sibling table writes — Rules 0A.2, 8A.1, 30, 50, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { SALARY_ADVANCE_AUDIT_ENTITY } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-constants/admin-finance-salary-advance-management.constants';
import { SalaryAdvanceEntity } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-repositories/salary-advance.entity';

import type { AdvanceAuditEventInput } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-types/admin-finance-salary-advance-management.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository operating strictly inside caller-owned UnitOfWork transaction. */
@Injectable()
export class AdminFinanceSalaryAdvanceManagementWriteRepository {
  /** Inserts one salary advance record and returns its UUID. */
  async insertAdvance(
    manager: EntityManager,
    values: QueryDeepPartialEntity<SalaryAdvanceEntity>,
  ): Promise<string> {
    const res = await manager.getRepository(SalaryAdvanceEntity).insert(values);
    return String(res.identifiers[0]?.id ?? '');
  }

  /** Appends immutable outbox event + redacted audit log atomically inside caller transaction. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: AdvanceAuditEventInput,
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
      entityType: SALARY_ADVANCE_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
