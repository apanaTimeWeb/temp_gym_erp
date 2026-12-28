// RESPONSIBILITY: Transactional TENANT_DB writes for win_back_outreach, events_outbox, and audit_logs (Rules 8A.1, 30, 50, 99).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB (zero writes to sibling tables).

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { CHURN_RECOVERY_AUDIT_ENTITY } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-constants/manager-communications-churn-recovery.constants';
import { WinBackOutreachEntity } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-repositories/win-back-outreach.entity';

import type { WinBackAuditEventInput } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-types/manager-communications-churn-recovery.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository owning direct win_back_outreach inserts strictly inside caller UnitOfWork TX. */
@Injectable()
export class ManagerCommChurnRecoveryWriteRepository {
  /** Inserts a new win-back outreach record inside the active transaction and returns its UUID. */
  async insertOutreach(
    manager: EntityManager,
    values: QueryDeepPartialEntity<WinBackOutreachEntity>,
  ): Promise<string> {
    const res = await manager.getRepository(WinBackOutreachEntity).insert(values);
    return String(res.identifiers[0]?.id ?? '');
  }

  /** Atomically appends a durable outbox event and redacted audit_logs entry inside the active TX (Rules 8A.1, 30). */
  async recordEventAndAudit(
    manager: EntityManager,
    input: WinBackAuditEventInput,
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
      entityType: CHURN_RECOVERY_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
