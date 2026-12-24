// RESPONSIBILITY: Read-only query service for current subscription & KPIs with tenant-versioned Redis cache and ?format=rag.
// FLOW: QueryController -> QueryService -> RedisCacheService -> ReadRepository (MASTER_DB + TENANT_DB) -> Mapper.

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  SUB_OVERVIEW_CACHE_CONFIG,
  SUB_OVERVIEW_MESSAGES,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-constants/admin-billing-subscriptions-overview.constants';
import {
  SubOverviewNotFoundException,
  SubOverviewQueryFailedException,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-exceptions/admin-billing-subscriptions-overview.exceptions';
import {
  formatKpisAsRag,
  formatSubscriptionAsRag,
  mapCurrentSubscription,
  mapSubscriptionKpis,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-mappers/admin-billing-subscriptions-overview.mapper';
import { AdminBillingSubscriptionsOverviewReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-repositories/admin-billing-subscriptions-overview-read.repository';

import type { SubscriptionOverviewQueryDto } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-dto/admin-billing-subscriptions-overview-query.dto';
import type {
  CurrentSubscriptionResult,
  SubscriptionKpisResult,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-types/admin-billing-subscriptions-overview.types';

/** Read-only service returning real subscription state and KPIs scoped strictly to verified JWT `gym_id`. */
@Injectable()
export class AdminBillingSubscriptionsOverviewQueryService {
  private readonly logger = new Logger(AdminBillingSubscriptionsOverviewQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminBillingSubscriptionsOverviewReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async getCacheVersion(gymId: string): Promise<string> {
    const verKey = this.redisCache.buildKey(SUB_OVERVIEW_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    const cached = await this.redisCache.get<string>(verKey);
    return cached.status === 'HIT' && cached.value ? cached.value : 'v0';
  }

  async getCurrentSubscription(query: SubscriptionOverviewQueryDto): Promise<CurrentSubscriptionResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const ver = await this.getCacheVersion(gymId);
      const cacheKey = this.redisCache.buildKey(SUB_OVERVIEW_CACHE_CONFIG.NAMESPACE, gymId, `${ver}:sub`);
      const cached = await this.redisCache.get<CurrentSubscriptionResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const [sub, gymCount] = await Promise.all([
          this.readRepo.findActiveSubscription(gymId),
          this.readRepo.countActiveTenantBranches(gymId),
        ]);
        if (!sub) throw new SubOverviewNotFoundException();
        payload = {
          success: true,
          message: SUB_OVERVIEW_MESSAGES.SUBSCRIPTION_OK,
          data: mapCurrentSubscription(sub, gymCount),
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, SUB_OVERVIEW_CACHE_CONFIG.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatSubscriptionAsRag(payload.data);
      return { ...payload, requestId };
    } catch (error) {
      if (error instanceof SubOverviewNotFoundException) throw error;
      this.logger.error(`Subscription overview failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new SubOverviewQueryFailedException();
    }
  }

  async getKpis(query: SubscriptionOverviewQueryDto): Promise<SubscriptionKpisResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const ver = await this.getCacheVersion(gymId);
      const cacheKey = this.redisCache.buildKey(SUB_OVERVIEW_CACHE_CONFIG.NAMESPACE, gymId, `${ver}:kpis`);
      const cached = await this.redisCache.get<SubscriptionKpisResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const [sub, totalInvoices] = await Promise.all([
          this.readRepo.findActiveSubscription(gymId),
          this.readRepo.countInvoices(gymId),
        ]);
        if (!sub) throw new SubOverviewNotFoundException();
        payload = {
          success: true,
          message: SUB_OVERVIEW_MESSAGES.KPIS_OK,
          data: mapSubscriptionKpis(sub, totalInvoices),
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, SUB_OVERVIEW_CACHE_CONFIG.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatKpisAsRag(payload.data);
      return { ...payload, requestId };
    } catch (error) {
      if (error instanceof SubOverviewNotFoundException) throw error;
      this.logger.error(`Subscription KPIs failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new SubOverviewQueryFailedException();
    }
  }
}
