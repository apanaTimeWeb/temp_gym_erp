// RESPONSIBILITY: Atomic orchestrator for POST /api/v1/admin/subscriptions/toggleAutoRenew with Rule 103 idempotency, FOR UPDATE lock, outbox event, and onAfterCommit cache bump.
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(MASTER_DB) -> onAfterCommit cache bump.

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  SUB_OVERVIEW_CACHE_CONFIG,
  SUB_OVERVIEW_EVENTS,
  SUB_OVERVIEW_MESSAGES,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-constants/admin-billing-subscriptions-overview.constants';
import {
  SubOverviewMutationFailedException,
  SubOverviewNotFoundException,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-exceptions/admin-billing-subscriptions-overview.exceptions';
import { AdminBillingSubscriptionsOverviewWriteRepository } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-repositories/admin-billing-subscriptions-overview-write.repository';

import type { ToggleAutoRenewResult } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-types/admin-billing-subscriptions-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Mutating orchestrator atomically flipping auto_renew for caller gym's active subscription. */
@Injectable()
export class AdminBillingSubscriptionsOverviewOrchestratorService {
  private readonly logger = new Logger(AdminBillingSubscriptionsOverviewOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly writeRepo: AdminBillingSubscriptionsOverviewWriteRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async bumpCacheVersion(gymId: string): Promise<void> {
    const verKey = this.redisCache.buildKey(SUB_OVERVIEW_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    await this.redisCache.set(verKey, generateUuidV4(), SUB_OVERVIEW_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  async toggleAutoRenew(
    actor: AuthenticatedActor,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ToggleAutoRenewResult>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();

    return this.idempotency.executeOnce<ToggleAutoRenewResult>(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: 'POST:/api/v1/admin/subscriptions/toggleAutoRenew',
        idempotencyKey,
        payload: { toggle: true },
      },
      async () => {
        try {
          await this.unitOfWork.execute(dataSource, async (session) => {
            const locked = await this.writeRepo.lockActiveSubscription(session.manager, gymId);
            if (!locked) throw new SubOverviewNotFoundException();
            const nextValue = !locked.auto_renew;
            await this.writeRepo.setAutoRenew(session.manager, gymId, locked.id, nextValue);
            await this.writeRepo.recordEventAndAudit(session.manager, {
              gymId,
              actorId: actor.userId,
              actorRole: actor.role,
              aggregateId: locked.id,
              correlationId: requestId,
              eventName: SUB_OVERVIEW_EVENTS.AUTO_RENEW_TOGGLED,
              eventPayload: { subscriptionId: locked.id, autoRenew: nextValue },
              oldValue: { autoRenew: Boolean(locked.auto_renew) },
              newValue: { autoRenew: nextValue },
            });
            session.onAfterCommit(() => this.bumpCacheVersion(gymId));
          });
          return {
            statusCode: HttpStatus.OK,
            body: { success: true, message: SUB_OVERVIEW_MESSAGES.AUTO_RENEW_UPDATED, data: null, requestId },
          };
        } catch (error) {
          if (error instanceof SubOverviewNotFoundException) throw error;
          this.logger.error(`Subscription autoRenew toggle failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
          throw new SubOverviewMutationFailedException();
        }
      },
    );
  }
}
