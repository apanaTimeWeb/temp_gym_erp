// RESPONSIBILITY: Coordinates durable idempotent plan CRUD, archive, and guarded soft-delete inside single-DB UnitOfWork (Rules 8B, 30, 103, 122).
// FLOW: CommandController -> IdempotencyService.executeOnce -> UnitOfWork -> Write/Lifecycle Repository -> ApiSuccess.

import { HttpStatus, Injectable } from '@nestjs/common';

import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SUPERADMIN_PLANS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-constants/superadmin-billing-plans-management.constants';
import { SuperadminPlanInvalidPayloadException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-exceptions/superadmin-billing-plans-management.exceptions';
import { mapPlanRowToWire } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-mappers/superadmin-billing-plans-management.mapper';
import { SuperadminBillingPlansLifecycleRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-repositories/superadmin-billing-plans-lifecycle.repository';
import { SuperadminBillingPlansWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-repositories/superadmin-billing-plans-write.repository';

import type { SuperadminPlanCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-dto/superadmin-billing-plans-create.dto';
import type { SuperadminPlanUpdateDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-dto/superadmin-billing-plans-update.dto';
import type { PlanWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-types/superadmin-billing-plans-management.types';
import type { IdempotencyResult } from '@/infrastructure/redis/idempotency.service';

type PlanSuccessEnvelope<T> = {
  success: true;
  message: string;
  data: T;
  requestId: string;
};

/** Write-side CQRS orchestrator enforcing UUIDv4 idempotency and single-DB transactions. */
@Injectable()
export class SuperadminBillingPlansOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly writeRepo: SuperadminBillingPlansWriteRepository,
    private readonly lifecycleRepo: SuperadminBillingPlansLifecycleRepository,
  ) {}

  /** Creates a SaaS plan idempotently (201 Created). */
  async createPlan(
    actorId: string,
    dto: SuperadminPlanCreateDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<PlanSuccessEnvelope<PlanWireItem>>> {
    const ds = await this.masterDb.getDataSource();
    const meta = this.buildAuditMeta(actorId);
    return this.idempotency.executeOnce<PlanSuccessEnvelope<PlanWireItem>>(
      {
        dataSource: ds,
        actorId,
        tenantScope: SUPERADMIN_PLANS_LIMITS.IDEMPOTENCY_SCOPE,
        endpoint: SUPERADMIN_PLANS_LIMITS.CREATE_ENDPOINT,
        idempotencyKey,
        payload: dto,
      },
      async () => {
        const row = await this.unitOfWork.execute(ds, (s) =>
          this.writeRepo.create(s.manager, dto, meta),
        );
        return {
          statusCode: HttpStatus.CREATED,
          body: {
            success: true,
            message: 'Subscription plan created.',
            data: mapPlanRowToWire(row),
            requestId: meta.correlationId,
          },
        };
      },
    );
  }

  /** Partially updates a SaaS plan and increments version_number idempotently. */
  async updatePlan(
    actorId: string,
    planId: string,
    dto: SuperadminPlanUpdateDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<PlanSuccessEnvelope<PlanWireItem>>> {
    const hasUpdateField = Object.values(dto).some((value) => value !== undefined);
    if (!hasUpdateField) {
      throw new SuperadminPlanInvalidPayloadException(
        'At least one plan field must be provided for update.',
      );
    }
    const ds = await this.masterDb.getDataSource();
    const meta = this.buildAuditMeta(actorId);
    return this.idempotency.executeOnce<PlanSuccessEnvelope<PlanWireItem>>(
      {
        dataSource: ds,
        actorId,
        tenantScope: SUPERADMIN_PLANS_LIMITS.IDEMPOTENCY_SCOPE,
        endpoint: SUPERADMIN_PLANS_LIMITS.UPDATE_ENDPOINT,
        idempotencyKey,
        payload: { planId, ...dto },
      },
      async () => {
        const row = await this.unitOfWork.execute(ds, (s) =>
          this.writeRepo.update(s.manager, planId, dto, meta),
        );
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true,
            message: 'Subscription plan updated.',
            data: mapPlanRowToWire(row),
            requestId: meta.correlationId,
          },
        };
      },
    );
  }

  /** Archives a SaaS plan idempotently without removing existing subscriptions. */
  async archivePlan(
    actorId: string,
    planId: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<PlanSuccessEnvelope<PlanWireItem>>> {
    const ds = await this.masterDb.getDataSource();
    const meta = this.buildAuditMeta(actorId);
    return this.idempotency.executeOnce<PlanSuccessEnvelope<PlanWireItem>>(
      {
        dataSource: ds,
        actorId,
        tenantScope: SUPERADMIN_PLANS_LIMITS.IDEMPOTENCY_SCOPE,
        endpoint: SUPERADMIN_PLANS_LIMITS.ARCHIVE_ENDPOINT,
        idempotencyKey,
        payload: { planId, isArchived: true },
      },
      async () => {
        const row = await this.unitOfWork.execute(ds, (s) =>
          this.lifecycleRepo.archive(s.manager, planId, meta),
        );
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true,
            message: 'Subscription plan archived.',
            data: mapPlanRowToWire(row),
            requestId: meta.correlationId,
          },
        };
      },
    );
  }

  /** Soft-deletes an unused SaaS plan idempotently returning data: null (409 if active tenants exist). */
  async deletePlan(
    actorId: string,
    planId: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<PlanSuccessEnvelope<null>>> {
    const ds = await this.masterDb.getDataSource();
    const meta = this.buildAuditMeta(actorId);
    return this.idempotency.executeOnce<PlanSuccessEnvelope<null>>(
      {
        dataSource: ds,
        actorId,
        tenantScope: SUPERADMIN_PLANS_LIMITS.IDEMPOTENCY_SCOPE,
        endpoint: SUPERADMIN_PLANS_LIMITS.DELETE_ENDPOINT,
        idempotencyKey,
        payload: { planId },
      },
      async () => {
        await this.unitOfWork.execute(ds, (s) =>
          this.lifecycleRepo.softDelete(s.manager, planId, meta),
        );
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true,
            message: 'Subscription plan deleted.',
            data: null,
            requestId: meta.correlationId,
          },
        };
      },
    );
  }

  private buildAuditMeta(actorId: string): {
    actorId: string;
    correlationId: string;
    ipAddress: string | null;
  } {
    const ctx = getCurrentRequestContext();
    return {
      actorId,
      correlationId: ctx?.requestId ?? generateUuidV4(),
      ipAddress: ctx?.client.ipAddress ?? null,
    };
  }
}
