// RESPONSIBILITY: Atomic orchestrator for POST /api/v1/admin/usage/upgrade-request with Rule 103 idempotency, outbox event, and onAfterCommit cache bump.
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(MASTER_DB) -> onAfterCommit cache bump.

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  USAGE_CACHE_CONFIG,
  USAGE_EVENTS,
  USAGE_MESSAGES,
} from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-constants/admin-billing-usage-analytics.constants';
import { normalizeUsagePlanTier } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-domain/admin-billing-usage-analytics.domain';
import {
  UsageAlreadyCurrentException,
  UsageInvalidTierException,
  UsageMutationFailedException,
  UsagePlanNotFoundException,
  UsageUpgradePendingException,
} from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-exceptions/admin-billing-usage-analytics.exceptions';
import { AdminBillingUsageAnalyticsWriteRepository } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-repositories/admin-billing-usage-analytics-write.repository';

import type { RequestUsageUpgradeDto } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-dto/admin-billing-usage-analytics.dto';
import type { UsageUpgradeRequestResult } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-types/admin-billing-usage-analytics.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Creates durable PENDING upgrade requests triggered from the usage analytics screen. */
@Injectable()
export class AdminBillingUsageAnalyticsOrchestratorService {
  private readonly logger = new Logger(AdminBillingUsageAnalyticsOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly writeRepo: AdminBillingUsageAnalyticsWriteRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async bumpCacheVersion(gymId: string): Promise<void> {
    const verKey = this.redisCache.buildKey(USAGE_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    await this.redisCache.set(verKey, generateUuidV4(), USAGE_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  async requestUpgrade(
    actor: AuthenticatedActor,
    dto: RequestUsageUpgradeDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<UsageUpgradeRequestResult>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const targetTier = normalizeUsagePlanTier(dto.planName);
    const dataSource = await this.masterDb.getDataSource();

    return this.idempotency.executeOnce<UsageUpgradeRequestResult>(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: 'POST:/api/v1/admin/usage/upgrade-request',
        idempotencyKey,
        payload: { planName: targetTier },
      },
      async () => {
        try {
          const upgradeId = generateUuidV4();
          const requestedAt = new Date().toISOString();
          await this.unitOfWork.execute(dataSource, async (session) => {
            const targetPlanId = await this.writeRepo.findPublicPlanIdByTier(session.manager, targetTier);
            if (!targetPlanId) throw new UsagePlanNotFoundException();

            const currentPlanId = await this.writeRepo.findCurrentPlanIdLocked(session.manager, gymId);
            if (currentPlanId === targetPlanId) throw new UsageAlreadyCurrentException();

            const pending = await this.writeRepo.hasPendingUpgradeRequest(session.manager, gymId);
            if (pending) throw new UsageUpgradePendingException();

            await this.writeRepo.insertUpgradeRequest(session.manager, {
              id: upgradeId,
              gymId,
              currentPlanId,
              requestedPlanId: targetPlanId,
              requestedByUserId: actor.userId,
              note: `Requested from usage analytics (${targetTier})`,
            });
            const snapshot = { upgradeRequestId: upgradeId, currentPlanId, requestedPlanId: targetPlanId, targetTier };
            await this.writeRepo.recordEventAndAudit(session.manager, {
              gymId,
              actorId: actor.userId,
              actorRole: actor.role,
              aggregateId: upgradeId,
              correlationId: requestId,
              eventName: USAGE_EVENTS.UPGRADE_REQUESTED,
              eventPayload: snapshot,
              newValue: snapshot,
            });
            session.onAfterCommit(() => this.bumpCacheVersion(gymId));
          });

          return {
            statusCode: HttpStatus.CREATED,
            body: {
              success: true,
              message: USAGE_MESSAGES.UPGRADE_REQUESTED,
              data: { requestId: upgradeId, planName: targetTier, status: 'PENDING', requestedAt },
              requestId,
            },
          };
        } catch (error) {
          if (
            error instanceof UsageInvalidTierException ||
            error instanceof UsagePlanNotFoundException ||
            error instanceof UsageAlreadyCurrentException ||
            error instanceof UsageUpgradePendingException
          ) { throw error; }
          this.logger.error(`Usage upgrade request failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
          throw new UsageMutationFailedException();
        }
      },
    );
  }
}
