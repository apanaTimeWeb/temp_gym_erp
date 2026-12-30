// RESPONSIBILITY: Read-only query service for GET /api/v1/admin/plans/fetchPlanRevenue with Redis cache, search, sort, pagination, and RAG projection.
// FLOW: QueryController -> QueryService -> RedisCacheService -> ReadRepository -> Mapper/Filter/Sort/Page/RAG.

import { Injectable, Logger } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  PLAN_REVENUE_CACHE_CONFIG,
  PLAN_REVENUE_DEFAULTS,
  PLAN_REVENUE_MESSAGES,
} from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-constants/admin-finance-plan-revenue-analytics.constants';
import {
  resolvePlanRevenueWindow,
  sortPlanRevenueRows,
} from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-domain/admin-finance-plan-revenue-analytics.domain';
import { PlanRevenueQueryFailedException } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-exceptions/admin-finance-plan-revenue-analytics.exceptions';
import { formatPlanRevenueAsRag } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-mappers/admin-finance-plan-revenue-analytics-rag.mapper';
import { mapPlanRevenueRecord } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-mappers/admin-finance-plan-revenue-analytics.mapper';
import { AdminFinancePlanRevenueAnalyticsReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-repositories/admin-finance-plan-revenue-analytics-read.repository';

import type { PlanRevenueQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-dto/admin-finance-plan-revenue-analytics.dto';
import type {
  PlanRevenueListResult,
  PlanRevenueRecordView,
} from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-types/admin-finance-plan-revenue-analytics.types';

/** Read-only service returning real plan-attributed revenue and renewal metrics. */
@Injectable()
export class AdminFinancePlanRevenueAnalyticsQueryService {
  private readonly logger = new Logger(AdminFinancePlanRevenueAnalyticsQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminFinancePlanRevenueAnalyticsReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  async fetchPlanRevenue(query: PlanRevenueQueryDto): Promise<PlanRevenueListResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const period = query.period ?? 'THIS_MONTH';
    const sortKey = query.sortKey ?? 'totalRevenue';
    const sortDir = query.sortDir ?? 'desc';
    const page = query.page ?? PLAN_REVENUE_DEFAULTS.DEFAULT_PAGE;
    const limit = query.limit ?? PLAN_REVENUE_DEFAULTS.DEFAULT_LIMIT;
    const search = query.search?.trim().toLowerCase() ?? '';

    try {
      const cacheKey = this.redisCache.buildKey(PLAN_REVENUE_CACHE_CONFIG.NAMESPACE, gymId, `period:${period}`);
      const cached = await this.redisCache.get<PlanRevenueRecordView[]>(cacheKey);
      let baseRows = cached.status === 'HIT' ? cached.value : null;

      if (!baseRows) {
        const timezone = await this.readRepo.getTenantTimezone(gymId);
        const window = resolvePlanRevenueWindow(period, timezone);
        const rawRows = await this.readRepo.fetchPlanRevenueRows(gymId, window);
        baseRows = rawRows.map(mapPlanRevenueRecord);
        await this.redisCache.set(cacheKey, baseRows, PLAN_REVENUE_CACHE_CONFIG.TTL_SECONDS);
      }

      const filtered = search
        ? baseRows.filter((r) => r.planName.toLowerCase().includes(search) || r.tier.toLowerCase().includes(search))
        : baseRows;
      const sorted = sortPlanRevenueRows(filtered, sortKey, sortDir);
      const total = sorted.length;
      const start = (page - 1) * limit;
      const paged = sorted.slice(start, start + limit);

      if (query.format === 'rag') return formatPlanRevenueAsRag(paged);
      return {
        success: true,
        message: PLAN_REVENUE_MESSAGES.LIST_OK,
        data: paged,
        meta: buildPaginationMeta(total, page, limit),
        requestId,
      };
    } catch (error) {
      this.logger.error(`Plan revenue analytics failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new PlanRevenueQueryFailedException();
    }
  }
}
