// RESPONSIBILITY: Read-only query service for SaaS subscription plans with tenant-versioned Redis cache and ?format=rag.
// FLOW: QueryController -> QueryService -> RedisCacheService -> ReadRepository (MASTER_DB) -> Mapper.

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  SUB_PLANS_CACHE_CONFIG,
  SUB_PLANS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-constants/admin-billing-subscription-plans.constants';
import { SubPlansQueryFailedException } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-exceptions/admin-billing-subscription-plans.exceptions';
import {
  formatSaasPlansAsRag,
  mapSaasPlanRow,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-mappers/admin-billing-subscription-plans.mapper';
import { AdminBillingSubscriptionPlansReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-repositories/admin-billing-subscription-plans-read.repository';

import type { ListSubscriptionPlansQueryDto } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-dto/admin-billing-subscription-plans-query.dto';
import type { SaasPlansListResult } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-types/admin-billing-subscription-plans.types';

/** Read-only service returning active public SaaS plans flagged with caller gym's `isCurrent`. */
@Injectable()
export class AdminBillingSubscriptionPlansQueryService {
  private readonly logger = new Logger(AdminBillingSubscriptionPlansQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminBillingSubscriptionPlansReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async getCacheVersion(gymId: string): Promise<string> {
    const verKey = this.redisCache.buildKey(SUB_PLANS_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    const cached = await this.redisCache.get<string>(verKey);
    return cached.status === 'HIT' && cached.value ? cached.value : 'v0';
  }

  async listPlans(query: ListSubscriptionPlansQueryDto): Promise<SaasPlansListResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const ver = await this.getCacheVersion(gymId);
      const cacheKey = this.redisCache.buildKey(SUB_PLANS_CACHE_CONFIG.NAMESPACE, gymId, `${ver}:plans`);
      const cached = await this.redisCache.get<SaasPlansListResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const [plans, currentPlanId] = await Promise.all([
          this.readRepo.listPublicActivePlans(),
          this.readRepo.findCurrentPlanIdForGym(gymId),
        ]);
        payload = {
          success: true,
          message: SUB_PLANS_MESSAGES.LIST_OK,
          data: plans.map((row) => mapSaasPlanRow(row, currentPlanId)),
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, SUB_PLANS_CACHE_CONFIG.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatSaasPlansAsRag(payload.data);
      return { ...payload, requestId };
    } catch (error) {
      this.logger.error(`Subscription plans list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new SubPlansQueryFailedException();
    }
  }
}
