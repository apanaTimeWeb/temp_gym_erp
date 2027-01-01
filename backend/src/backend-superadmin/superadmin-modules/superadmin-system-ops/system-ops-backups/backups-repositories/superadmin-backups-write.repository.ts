// RESPONSIBILITY: Transactional MASTER_DB writes for schedules, backup triggers, restore runs, outbox, and audit_logs (Rules 8A.1, 30, 99).
// FLOW: Orchestrator -> UnitOfWork -> SuperadminBackupsWriteRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { BACKUPS_DEFAULTS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-constants/superadmin-backups.constants';
import {
  PlatformBackupRestoreStatus,
  PlatformBackupStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-constants/superadmin-backups.enums';
import { PlatformBackupRestoreRunEntity } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-repositories/platform-backup-restore-run.entity';
import { PlatformBackupScheduleEntity } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-repositories/platform-backup-schedule.entity';
import { PlatformBackupEntity } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-repositories/platform-backup.entity';

import type {
  RawBackupRow,
  RawBackupScheduleRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-types/superadmin-backups.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

interface AuditAndEventInput {
  readonly eventName: string;
  readonly entityType: string;
  readonly entityId: string;
  readonly gymId: string | null;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly payload: Record<string, unknown>;
}

/** Intention-revealing write repository keeping locks and outbox/audit writes inside UnitOfWork. */
@Injectable()
export class SuperadminBackupsWriteRepository {
  /** Locks and upserts the single active global schedule row (protected by UQ_plat_bkp_sched_global_act). */
  async upsertGlobalSchedule(
    manager: EntityManager,
    input: { cronExpression: string; retentionDays: number },
  ): Promise<RawBackupScheduleRow> {
    const existingRaw: unknown = await manager.query(
      `SELECT "id"
       FROM "platform_backup_schedules"
       WHERE "gym_id" IS NULL AND "deleted_at" IS NULL
       LIMIT 1
       FOR UPDATE`,
    );
    const existing = extractReturningRows<{ id: string }>(existingRaw)[0];

    if (existing) {
      const updatedRaw: unknown = await manager.query(
        `UPDATE "platform_backup_schedules"
         SET "cron_expr" = $2::varchar, "retention_days" = $3::int, "updated_at" = now()
         WHERE "id" = $1::uuid AND "deleted_at" IS NULL
         RETURNING "id", "cron_expr", "retention_days", "is_enabled", "updated_at"`,
        [existing.id, input.cronExpression, input.retentionDays],
      );
      return extractReturningRows<RawBackupScheduleRow>(updatedRaw)[0]!;
    }

    const repo = manager.getRepository(PlatformBackupScheduleEntity);
    const saved = await repo.save(
      repo.create({
        gymId: null,
        name: BACKUPS_DEFAULTS.GLOBAL_SCHEDULE_NAME,
        cronExpr: input.cronExpression,
        retentionDays: input.retentionDays,
        isEnabled: true,
      }),
    );
    return {
      id: saved.id,
      cron_expr: saved.cronExpr,
      retention_days: saved.retentionDays,
      is_enabled: saved.isEnabled,
      updated_at: saved.updatedAt,
    };
  }

  /** Inserts an honest PENDING global backup row awaiting external pg_dump worker upload. */
  async insertPendingGlobalBackup(
    manager: EntityManager,
    scheduleId: string | null,
  ): Promise<string> {
    const id = generateUuidV4();
    const repo = manager.getRepository(PlatformBackupEntity);
    const saved = await repo.save(
      repo.create({
        id,
        gymId: null,
        scheduleId,
        databaseName: BACKUPS_DEFAULTS.MASTER_DB_LABEL,
        objectKey: `backups/pending/${id}.dump`,
        storageReady: false,
        status: PlatformBackupStatus.PENDING,
        sizeBytes: '0',
        completedAt: null,
      }),
    );
    return saved.id;
  }

  /** Locks one active backup row inside UnitOfWork before validating restore eligibility. */
  async lockActiveBackupById(
    manager: EntityManager,
    backupId: string,
  ): Promise<RawBackupRow | null> {
    const raw: unknown = await manager.query(
      `SELECT
         b."id", b."gym_id", g."gym_name", g."db_name", b."database_name",
         b."object_key", b."storage_ready", b."status", b."size_bytes",
         b."completed_at", b."created_at"
       FROM "platform_backups" b
       LEFT JOIN "platform_gyms" g ON g."id" = b."gym_id" AND g."deleted_at" IS NULL
       WHERE b."id" = $1::uuid AND b."deleted_at" IS NULL
       FOR UPDATE OF b`,
      [backupId],
    );
    return extractReturningRows<RawBackupRow>(raw)[0] ?? null;
  }

  /** Inserts an honest PENDING restore run row inside platform_backup_restore_runs. */
  async insertPendingRestoreRun(
    manager: EntityManager,
    input: {
      backupId: string;
      gymId: string | null;
      scope: string;
      requestedByUserId: string | null;
    },
  ): Promise<string> {
    const repo = manager.getRepository(PlatformBackupRestoreRunEntity);
    const saved = await repo.save(
      repo.create({
        backupId: input.backupId,
        gymId: input.gymId,
        scope: input.scope,
        status: PlatformBackupRestoreStatus.PENDING,
        durationMinutes: 0,
        requestedByUserId: input.requestedByUserId,
        completedAt: null,
      }),
    );
    return saved.id;
  }

  /** Writes transactional outbox event and PII-free immutable audit log atomically. */
  async recordEventAndAudit(manager: EntityManager, input: AuditAndEventInput): Promise<void> {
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
      entityType: input.entityType,
      entityId: input.entityId,
      oldValue: null,
      newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(auditRow);
  }
}
