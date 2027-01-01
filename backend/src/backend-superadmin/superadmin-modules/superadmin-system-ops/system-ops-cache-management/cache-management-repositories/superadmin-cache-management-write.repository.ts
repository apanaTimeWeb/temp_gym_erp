// RESPONSIBILITY: Transactional MASTER_DB writes recording outbox events and PII-free audit logs for cache flushes (Rules 8A.1, 30, 99).
// FLOW: Orchestrator -> UnitOfWork -> SuperadminCacheManagementWriteRepository -> events_outbox + audit_logs.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { CACHE_AUDIT_ENTITY_TYPE } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/cache-management-constants/superadmin-cache-management.constants';

import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

interface CacheAuditAndEventInput {
  readonly eventName: string;
  readonly entityId: string;
  readonly gymId: string | null;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly payload: Record<string, unknown>;
}

/** Write repository persisting cache flush events and immutable audit entries inside UnitOfWork. */
@Injectable()
export class SuperadminCacheManagementWriteRepository {
  /** Inserts outbox event and PII-free audit log row atomically (captures request ip_address). */
  async recordEventAndAudit(manager: EntityManager, input: CacheAuditAndEventInput): Promise<void> {
    const outboxRow: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: null,
      aggregateId: input.entityId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outboxRow);

    const auditRow: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: null,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: input.eventName,
      entityType: CACHE_AUDIT_ENTITY_TYPE,
      entityId: input.entityId,
      oldValue: null,
      newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(auditRow);
  }
}
