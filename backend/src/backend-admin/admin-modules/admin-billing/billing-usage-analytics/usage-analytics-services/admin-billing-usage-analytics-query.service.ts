// RESPONSIBILITY: Read-only query service for GET /api/v1/admin/usage with tenant-versioned Redis cache and local RAG mapper.
// FLOW: QueryController -> QueryService -> RedisCacheService -> ReadRepository (MASTER_DB + TENANT_DB) -> Mapper/RAG Mapper.

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  USAGE_CACHE_CONFIG,
  USAGE_MESSAGES,
} from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-constants/admin-billing-usage-analytics.constants';
import {
  UsageNotFoundException,
  UsageQueryFailedException,
} from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-exceptions/admin-billing-usage-analytics.exceptions';
import { formatUsageAnalyticsAsRag } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-mappers/admin-billing-usage-analytics-rag.mapper';
import { mapUsageAnalytics } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-mappers/admin-billing-usage-analytics.mapper';
import { AdminBillingUsageAnalyticsReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-repositories/admin-billing-usage-analytics-read.repository';

import type { UsageAnalyticsQueryDto } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-dto/admin-billing-usage-analytics.dto';
import type { UsageAnalyticsResult } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-types/admin-billing-usage-analytics.types';

/** Read-only service returning real metered usage and live tenant resource counts. */
@Injectable()
export class AdminBillingUsageAnalyticsQueryService {
  private readonly logger = new Logger(AdminBillingUsageAnalyticsQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminBillingUsageAnalyticsReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async getCacheVersion(gymId: string): Promise<string> {
    const verKey = this.redisCache.buildKey(USAGE_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    const cached = await this.redisCache.get<string>(verKey);
    return cached.status === 'HIT' && cached.value ? cached.value : 'v0';
  }

  async getMyUsage(query: UsageAnalyticsQueryDto): Promise<UsageAnalyticsResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const ver = await this.getCacheVersion(gymId);
      const cacheKey = this.redisCache.buildKey(USAGE_CACHE_CONFIG.NAMESPACE, gymId, `${ver}:usage`);
      const cached = await this.redisCache.get<UsageAnalyticsResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const [sub, meters, counts, plans] = await Promise.all([
          this.readRepo.findActiveSubscription(gymId),
          this.readRepo.fetchUsageMeters(gymId),
          this.readRepo.fetchTenantResourceCounts(gymId),
          this.readRepo.fetchActivePlans(),
        ]);
        if (!sub) throw new UsageNotFoundException();
        payload = {
          success: true,
          message: USAGE_MESSAGES.USAGE_OK,
          data: mapUsageAnalytics(gymId, sub, meters, counts, plans),
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, USAGE_CACHE_CONFIG.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatUsageAnalyticsAsRag(payload.data);
      return { ...payload, requestId };
    } catch (error) {
      if (error instanceof UsageNotFoundException) throw error;
      this.logger.error(`Usage analytics failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new UsageQueryFailedException();
    }
  }
}
