// RESPONSIBILITY: Command orchestrator protecting schedule update, snapshot trigger, and restore queue with durable PG idempotency (Rules 8A.1, 75, 103, 113).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork -> ReadRepo/WriteRepo.

import { BadRequestException, HttpStatus, Injectable } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  BACKUPS_AUDIT_ENTITY,
  BACKUPS_DEFAULTS,
  SUPERADMIN_BACKUPS_EVENTS,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-constants/superadmin-backups.constants';
import { PlatformBackupStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-constants/superadmin-backups.enums';
import {
  isUuidValue,
  isValidBackupCronExpression,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-domain/superadmin-backups.domain';
import {
  SuperadminBackupInvalidCronException,
  SuperadminBackupNotFoundException,
  SuperadminBackupRestoreNotReadyException,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-exceptions/superadmin-backups.exceptions';
import { SuperadminBackupsMapper } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-mappers/superadmin-backups.mapper';
import { SuperadminBackupsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-repositories/superadmin-backups-read.repository';
import { SuperadminBackupsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-repositories/superadmin-backups-write.repository';

import type { SuperadminBackupsUpdateScheduleDto } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-dto/superadmin-backups.dto';
import type {
  BackupScheduleWire,
  IdempotentBackupResult,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-types/superadmin-backups.types';

/** Orchestrates idempotent backup schedule updates, async backup triggers, and restore queue requests. */
@Injectable()
export class SuperadminBackupsOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: SuperadminBackupsReadRepository,
    private readonly writeRepo: SuperadminBackupsWriteRepository,
  ) {}

  /** Updates or initializes the single global backup schedule row inside UnitOfWork. */
  async updateSchedule(
    dto: SuperadminBackupsUpdateScheduleDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentBackupResult<BackupScheduleWire>> {
    if (!isValidBackupCronExpression(dto.cronExpression)) {
      throw new SuperadminBackupInvalidCronException();
    }
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();
    const cronExpression = dto.cronExpression.trim();
    const retentionDays = dto.retentionDays;

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'PATCH /api/v1/superadmin/system-ops/backups/schedule',
        idempotencyKey,
        payload: { cronExpression, retentionDays },
      },
      async () => {
        const wire = await this.unitOfWork.execute(dataSource, async (session) => {
          const saved = await this.writeRepo.upsertGlobalSchedule(session.manager, {
            cronExpression,
            retentionDays,
          });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: SUPERADMIN_BACKUPS_EVENTS.SCHEDULE_UPDATED,
            entityType: BACKUPS_AUDIT_ENTITY.SCHEDULE,
            entityId: saved.id,
            gymId: null,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            payload: { scheduleId: saved.id, cronExpression, retentionDays },
          });
          return SuperadminBackupsMapper.toScheduleWire(saved);
        });
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: 'Backup schedule updated.',
            data: wire,
            requestId,
          },
        };
      },
    );
  }

  /** Queues an honest PENDING global backup snapshot and emits SUPERADMIN.BACKUP.TRIGGERED (202 Accepted). */
  async triggerBackup(idempotencyKey: string | undefined): Promise<IdempotentBackupResult<null>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/superadmin/system-ops/backups/trigger',
        idempotencyKey,
        payload: { operation: 'TRIGGER_GLOBAL_BACKUP' },
      },
      async () => {
        await this.unitOfWork.execute(dataSource, async (session) => {
          const schedule = await this.readRepo.findGlobalSchedule(session.manager);
          const backupId = await this.writeRepo.insertPendingGlobalBackup(
            session.manager,
            schedule?.id ?? null,
          );
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: SUPERADMIN_BACKUPS_EVENTS.TRIGGERED,
            entityType: BACKUPS_AUDIT_ENTITY.BACKUP,
            entityId: backupId,
            gymId: null,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            payload: {
              backupId,
              scheduleId: schedule?.id ?? null,
              status: PlatformBackupStatus.PENDING,
            },
          });
        });
        return {
          statusCode: HttpStatus.ACCEPTED,
          body: {
            success: true as const,
            message: 'Backup snapshot queued.',
            data: null,
            requestId,
          },
        };
      },
    );
  }

  /** Queues an honest PENDING restore run for a COMPLETED snapshot (409 otherwise; 202 Accepted). */
  async restoreBackup(
    backupId: string,
    idempotencyKey: string | undefined,
    confirmationPhrase?: string,
  ): Promise<IdempotentBackupResult<null>> {
    if (confirmationPhrase !== 'RESTORE') {
      throw new BadRequestException({
        message: 'Explicit confirmationPhrase "RESTORE" is required to queue a backup restore.',
        error: 'VALIDATION_ERROR',
        errorCode: 'BACKUP.RESTORE.CONFIRMATION_REQUIRED',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: `POST /api/v1/superadmin/system-ops/backups/${backupId}/restore`,
        idempotencyKey,
        payload: { backupId, operation: 'RESTORE_SNAPSHOT' },
      },
      async () => {
        await this.unitOfWork.execute(dataSource, async (session) => {
          const locked = await this.writeRepo.lockActiveBackupById(session.manager, backupId);
          if (!locked) throw new SuperadminBackupNotFoundException(backupId);
          if (locked.status !== PlatformBackupStatus.COMPLETED) {
            throw new SuperadminBackupRestoreNotReadyException();
          }
          const scope = locked.gym_name ?? locked.database_name ?? BACKUPS_DEFAULTS.MASTER_DB_LABEL;
          const runId = await this.writeRepo.insertPendingRestoreRun(session.manager, {
            backupId,
            gymId: locked.gym_id,
            scope,
            requestedByUserId: isUuidValue(actor.userId) ? actor.userId : null,
          });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: SUPERADMIN_BACKUPS_EVENTS.RESTORE_REQUESTED,
            entityType: BACKUPS_AUDIT_ENTITY.RESTORE_RUN,
            entityId: runId,
            gymId: locked.gym_id,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            payload: { restoreRunId: runId, backupId, scope },
          });
        });
        return {
          statusCode: HttpStatus.ACCEPTED,
          body: {
            success: true as const,
            message: 'Backup restore request queued.',
            data: null,
            requestId,
          },
        };
      },
    );
  }
}
