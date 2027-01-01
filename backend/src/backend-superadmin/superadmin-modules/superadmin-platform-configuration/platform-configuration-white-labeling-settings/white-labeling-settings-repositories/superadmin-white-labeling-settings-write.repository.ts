// RESPONSIBILITY: Transactional MASTER_DB writes for platform_custom_domains status, outbox, and audit_logs (Rules 8A.1, 30, 99).
// FLOW: Orchestrator -> UnitOfWork -> SuperadminWhiteLabelWriteRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { WHITE_LABEL_AUDIT_ENTITY_TYPE } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-constants/superadmin-white-labeling-settings.constants';

import type {
  PlatformDomainSslStatus,
  PlatformDomainStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-constants/superadmin-white-labeling-settings.enums';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

interface LockedDomainRow {
  readonly id: string;
  readonly gym_id: string;
  readonly domain: string;
  readonly status: string;
  readonly ssl_status: string;
}

interface AuditAndEventInput {
  readonly eventName: string;
  readonly domainId: string;
  readonly gymId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly payload: Record<string, unknown>;
}

/** Write repository owning platform_custom_domains transitions under FOR UPDATE locking. */
@Injectable()
export class SuperadminWhiteLabelWriteRepository {
  /** Locks one active custom domain row inside UnitOfWork. */
  async lockActiveById(manager: EntityManager, domainId: string): Promise<LockedDomainRow | null> {
    const raw: unknown = await manager.query(
      `SELECT d."id", d."gym_id", d."domain", d."status", d."ssl_status"
       FROM "platform_custom_domains" d
       INNER JOIN "platform_gyms" g ON g."id" = d."gym_id"
       WHERE d."id" = $1::uuid AND d."deleted_at" IS NULL AND g."deleted_at" IS NULL
       FOR UPDATE OF d`,
      [domainId],
    );
    return extractReturningRows<LockedDomainRow>(raw)[0] ?? null;
  }

  /** Updates status, ssl_status, and verified_at atomically. */
  async updateStatus(
    manager: EntityManager,
    input: {
      domainId: string;
      status: PlatformDomainStatus;
      sslStatus: PlatformDomainSslStatus;
      verifiedAt: Date | null;
    },
  ): Promise<void> {
    await manager.query(
      `UPDATE "platform_custom_domains"
       SET "status" = $2::plat_domain_status_enum,
           "ssl_status" = $3::plat_domain_ssl_status_enum,
           "verified_at" = $4::timestamptz,
           "updated_at" = now()
       WHERE "id" = $1::uuid AND "deleted_at" IS NULL`,
      [input.domainId, input.status, input.sslStatus, input.verifiedAt],
    );
  }

  /** Writes transactional outbox event and immutable audit log atomically. */
  async recordEventAndAudit(manager: EntityManager, input: AuditAndEventInput): Promise<void> {
    const outboxRow: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: null,
      aggregateId: input.domainId,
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
      entityType: WHITE_LABEL_AUDIT_ENTITY_TYPE,
      entityId: input.domainId,
      oldValue: null,
      newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(auditRow);
  }
}
