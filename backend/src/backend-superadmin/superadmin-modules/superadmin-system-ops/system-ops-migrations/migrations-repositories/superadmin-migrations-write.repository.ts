// RESPONSIBILITY: Transactional MASTER_DB writes queuing PENDING rollout runs, outbox events, and audit logs (Rules 8A.1, 30, 99).
// FLOW: Orchestrator -> UnitOfWork -> SuperadminMigrationsWriteRepository -> runs + events_outbox + audit_logs.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import {
  MIGRATIONS_AUDIT_ENTITY_TYPE,
  SUPERADMIN_MIGRATIONS_EVENTS,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-constants/superadmin-migrations.constants';
import {
  PlatformTenantMigrationRunEntity,
  TenantMigrationRunStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-repositories/platform-tenant-migration-run.entity';

import type { ActiveTenantMigrationTarget } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-types/superadmin-migrations.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Transactional write repository strictly operating inside UnitOfWork EntityManager. */
@Injectable()
export class SuperadminMigrationsWriteRepository {
  /** Returns gym UUIDs that already have a PENDING or RUNNING rollout for the given targetVersion. */
  async findInFlightGymIdsForVersion(
    manager: EntityManager,
    gymIds: readonly string[],
    targetVersion: string,
  ): Promise<Set<string>> {
    const rows = (await manager.query(
      `SELECT DISTINCT "gym_id"
       FROM "platform_tenant_migration_runs"
       WHERE "gym_id" = ANY($1::uuid[])
         AND "to_version" = $2::varchar
         AND "status" IN ('PENDING'::plat_mig_run_status_enum, 'RUNNING'::plat_mig_run_status_enum)`,
      [gymIds, targetVersion],
    )) as Array<{ gym_id: string }>;
    return new Set(rows.map((r) => r.gym_id));
  }

  /** Inserts honest PENDING migration run records for queued gyms (never fakes SUCCEEDED). */
  async insertPendingRuns(
    manager: EntityManager,
    targets: readonly ActiveTenantMigrationTarget[],
    targetVersion: string,
  ): Promise<string[]> {
    const createdIds: string[] = [];
    const repo = manager.getRepository(PlatformTenantMigrationRunEntity);
    for (const target of targets) {
      const id = generateUuidV4();
      const row: QueryDeepPartialEntity<PlatformTenantMigrationRunEntity> = {
        id,
        gymId: target.gym_id,
        fromVersion: target.latest_version,
        toVersion: targetVersion,
        status: TenantMigrationRunStatus.PENDING,
        errorSummary: null,
        finishedAt: null,
      };
      await repo.insert(row);
      createdIds.push(id);
    }
    return createdIds;
  }

  /** Atomically appends SUPERADMIN.MIGRATION.TRIGGERED outbox event and PII-free audit entry. */
  async recordTriggeredEventAndAudit(
    manager: EntityManager,
    input: {
      readonly entityId: string;
      readonly targetVersion: string;
      readonly queuedGymCount: number;
      readonly skippedInFlightCount: number;
      readonly actorId: string;
      readonly actorRole: string;
      readonly correlationId: string;
    },
  ): Promise<void> {
    const payload = {
      targetVersion: input.targetVersion,
      queuedGymCount: input.queuedGymCount,
      skippedInFlightCount: input.skippedInFlightCount,
      status: TenantMigrationRunStatus.PENDING,
    };

    const outboxRow: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: SUPERADMIN_MIGRATIONS_EVENTS.TRIGGERED,
      eventVersion: 1,
      gymId: null,
      branchId: null,
      aggregateId: input.entityId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: payload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outboxRow);

    const auditRow: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: null,
      branchId: null,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: SUPERADMIN_MIGRATIONS_EVENTS.TRIGGERED,
      entityType: MIGRATIONS_AUDIT_ENTITY_TYPE,
      entityId: input.entityId,
      oldValue: null,
      newValue: payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(auditRow);
  }
}
