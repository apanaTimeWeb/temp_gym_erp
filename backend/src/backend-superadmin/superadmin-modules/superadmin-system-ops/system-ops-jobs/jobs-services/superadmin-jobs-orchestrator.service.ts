// RESPONSIBILITY: Command orchestrator guarding single-job mutations with durable PG idempotency and UnitOfWork (Rules 30, 75, 103, 106).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(FOR UPDATE + WriteRepo + audit_logs).

import { HttpStatus, Injectable } from '@nestjs/common';

import { OutboxEventStatus } from '@/core/entities/events-outbox.entity';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  JOBS_AUDIT_ACTIONS,
  JOBS_CANCELLED_SENTINEL,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-constants/superadmin-jobs.constants';
import {
  SuperadminJobInvalidStateException,
  SuperadminJobNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-exceptions/superadmin-jobs.exceptions';
import { SuperadminJobsMapper } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-mappers/superadmin-jobs.mapper';
import { SuperadminJobsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-repositories/superadmin-jobs-write.repository';

import type {
  BackgroundJobWire,
  IdempotentJobResult,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-types/superadmin-jobs.types';

/** Orchestrates single-job retry, cancel, and delete commands without emitting self-referential outbox events. */
@Injectable()
export class SuperadminJobsOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly writeRepo: SuperadminJobsWriteRepository,
  ) {}

  /** Retries one FAILED or cancelled job by UUID (404 missing, 409 non-FAILED). */
  async retryJob(
    jobId: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentJobResult<BackgroundJobWire>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: `POST /api/v1/superadmin/system-ops/jobs/${jobId}/retry`,
        idempotencyKey,
        payload: { jobId },
      },
      async () => {
        const updated = await this.unitOfWork.execute(dataSource, async (session) => {
          const current = await this.writeRepo.lockById(session.manager, jobId);
          if (!current) throw new SuperadminJobNotFoundException(jobId);
          if (current.status !== OutboxEventStatus.FAILED) {
            throw new SuperadminJobInvalidStateException(
              'Only failed or cancelled jobs can be retried.',
            );
          }
          const next = await this.writeRepo.retryById(session.manager, jobId);
          if (!next) throw new SuperadminJobNotFoundException(jobId);
          await this.writeRepo.recordAudit(session.manager, {
            action: JOBS_AUDIT_ACTIONS.RETRY_ONE,
            entityId: jobId,
            gymId: current.gym_id,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            oldValue: {
              status: current.status,
              isCancelled: current.last_error === JOBS_CANCELLED_SENTINEL,
            },
            newValue: { status: next.status },
          });
          return next;
        });
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: 'Background job queued for retry.',
            data: SuperadminJobsMapper.toJobWire(updated),
            requestId,
          },
        };
      },
    );
  }

  /** Cancels one PENDING job by marking FAILED + CANCELLED_BY_SUPERADMIN sentinel (404/409). */
  async cancelJob(
    jobId: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentJobResult<BackgroundJobWire>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: `POST /api/v1/superadmin/system-ops/jobs/${jobId}/cancel`,
        idempotencyKey,
        payload: { jobId },
      },
      async () => {
        const updated = await this.unitOfWork.execute(dataSource, async (session) => {
          const current = await this.writeRepo.lockById(session.manager, jobId);
          if (!current) throw new SuperadminJobNotFoundException(jobId);
          if (current.status !== OutboxEventStatus.PENDING) {
            throw new SuperadminJobInvalidStateException(
              'Only delayed (pending) jobs can be cancelled.',
            );
          }
          const next = await this.writeRepo.cancelPendingById(session.manager, jobId);
          if (!next) throw new SuperadminJobNotFoundException(jobId);
          await this.writeRepo.recordAudit(session.manager, {
            action: JOBS_AUDIT_ACTIONS.CANCEL_ONE,
            entityId: jobId,
            gymId: current.gym_id,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            oldValue: { status: current.status },
            newValue: { status: next.status, isCancelled: true },
          });
          return next;
        });
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: 'Background job cancelled.',
            data: SuperadminJobsMapper.toJobWire(updated),
            requestId,
          },
        };
      },
    );
  }

  /** Deletes one non-PENDING job by UUID (404 missing, 409 PENDING live event). */
  async deleteJob(
    jobId: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentJobResult<null>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: `DELETE /api/v1/superadmin/system-ops/jobs/${jobId}`,
        idempotencyKey,
        payload: { jobId },
      },
      async () => {
        await this.unitOfWork.execute(dataSource, async (session) => {
          const current = await this.writeRepo.lockById(session.manager, jobId);
          if (!current) throw new SuperadminJobNotFoundException(jobId);
          if (current.status === OutboxEventStatus.PENDING) {
            throw new SuperadminJobInvalidStateException(
              'Pending jobs cannot be deleted before delivery or cancellation.',
            );
          }
          await this.writeRepo.deleteNonPendingById(session.manager, jobId);
          await this.writeRepo.recordAudit(session.manager, {
            action: JOBS_AUDIT_ACTIONS.DELETE_ONE,
            entityId: jobId,
            gymId: current.gym_id,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            oldValue: {
              status: current.status,
              eventName: current.event_name,
            },
            newValue: null,
          });
        });
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true as const,
            message: 'Background job deleted.',
            data: null,
            requestId,
          },
        };
      },
    );
  }
}
