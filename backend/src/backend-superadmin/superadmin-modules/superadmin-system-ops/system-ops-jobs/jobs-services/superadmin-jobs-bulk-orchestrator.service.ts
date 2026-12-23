// RESPONSIBILITY: Command orchestrator guarding batch/bulk job mutations with durable PG idempotency and UnitOfWork (Rules 30, 75, 103, 106).
// FLOW: BulkCommandController -> BulkOrchestrator -> IdempotencyService -> UnitOfWork(WriteRepo + audit_logs; ZERO outbox self-emission).

import { HttpStatus, Injectable } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { JOBS_AUDIT_ACTIONS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-constants/superadmin-jobs.constants';
import { normalizeJobIds } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-domain/superadmin-jobs.domain';
import { SuperadminJobsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-repositories/superadmin-jobs-write.repository';

import type { SuperadminJobsBulkIdsDto } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-dto/superadmin-jobs.dto';
import type { IdempotentJobResult } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-types/superadmin-jobs.types';

/** Orchestrates batch/bulk background-job commands strictly without emitting self-referential outbox events. */
@Injectable()
export class SuperadminJobsBulkOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly writeRepo: SuperadminJobsWriteRepository,
  ) {}

  /** Retries all non-cancelled FAILED outbox rows in one atomic transaction. */
  async retryAll(
    idempotencyKey: string | undefined,
  ): Promise<IdempotentJobResult<{ queuedCount: number }>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/superadmin/system-ops/jobs/retry-all',
        idempotencyKey,
        payload: { scope: 'ALL_NON_CANCELLED_FAILED' },
      },
      async () => {
        const queuedCount = await this.unitOfWork.execute(dataSource, async (session) => {
          const count = await this.writeRepo.retryAllFailed(session.manager);
          await this.writeRepo.recordAudit(session.manager, {
            action: JOBS_AUDIT_ACTIONS.RETRY_ALL,
            entityId: generateUuidV4(),
            gymId: null,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            oldValue: null,
            newValue: { queuedCount: count },
          });
          return count;
        });
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: 'Failed background jobs queued for retry.',
            data: { queuedCount },
            requestId,
          },
        };
      },
    );
  }

  /** Deletes all completed (PUBLISHED) history records from MASTER_DB.events_outbox. */
  async clearCompleted(
    idempotencyKey: string | undefined,
  ): Promise<IdempotentJobResult<{ affectedCount: number }>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/superadmin/system-ops/jobs/clear-completed',
        idempotencyKey,
        payload: { scope: 'ALL_PUBLISHED' },
      },
      async () => {
        const affectedCount = await this.unitOfWork.execute(dataSource, async (session) => {
          const count = await this.writeRepo.clearCompleted(session.manager);
          await this.writeRepo.recordAudit(session.manager, {
            action: JOBS_AUDIT_ACTIONS.CLEAR_COMPLETED,
            entityId: generateUuidV4(),
            gymId: null,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            oldValue: null,
            newValue: { affectedCount: count },
          });
          return count;
        });
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: 'Completed background jobs cleared.',
            data: { affectedCount },
            requestId,
          },
        };
      },
    );
  }

  /** Retries explicitly selected FAILED or cancelled job IDs. */
  async bulkRetry(
    dto: SuperadminJobsBulkIdsDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentJobResult<{ affectedCount: number }>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();
    const ids = normalizeJobIds(dto.ids);

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/superadmin/system-ops/jobs/bulk-retry',
        idempotencyKey,
        payload: { ids },
      },
      async () => {
        const affectedCount = await this.unitOfWork.execute(dataSource, async (session) => {
          const count = await this.writeRepo.bulkRetryFailed(session.manager, ids);
          await this.writeRepo.recordAudit(session.manager, {
            action: JOBS_AUDIT_ACTIONS.BULK_RETRY,
            entityId: generateUuidV4(),
            gymId: null,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            oldValue: null,
            newValue: { requestedCount: ids.length, affectedCount: count },
          });
          return count;
        });
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: 'Selected failed jobs queued for retry.',
            data: { affectedCount },
            requestId,
          },
        };
      },
    );
  }

  /** Deletes explicitly selected non-PENDING job IDs (skips PENDING live events safely). */
  async bulkDelete(
    dto: SuperadminJobsBulkIdsDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentJobResult<{ affectedCount: number }>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();
    const ids = normalizeJobIds(dto.ids);

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/superadmin/system-ops/jobs/bulk-delete',
        idempotencyKey,
        payload: { ids },
      },
      async () => {
        const affectedCount = await this.unitOfWork.execute(dataSource, async (session) => {
          const count = await this.writeRepo.bulkDeleteNonPending(session.manager, ids);
          await this.writeRepo.recordAudit(session.manager, {
            action: JOBS_AUDIT_ACTIONS.BULK_DELETE,
            entityId: generateUuidV4(),
            gymId: null,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            oldValue: null,
            newValue: { requestedCount: ids.length, affectedCount: count },
          });
          return count;
        });
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: 'Selected jobs deleted.',
            data: { affectedCount },
            requestId,
          },
        };
      },
    );
  }
}
