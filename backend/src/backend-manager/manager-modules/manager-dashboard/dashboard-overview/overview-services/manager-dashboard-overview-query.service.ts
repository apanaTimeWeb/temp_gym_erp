// RESPONSIBILITY: Read-only aggregator service coordinating concern-split repos in parallel with tenant-scoped caching (Rules 0G, 71, 106, 118).
// FLOW: QueryController -> QueryService -> MetricsRepo/FinanceRepo/ListsRepo -> Mapper -> ManagerDashboardOverviewStatsWire.

import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { formatDateInTimezone, isValidIanaTimezone } from '@/core/utils/date-timezone.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  DASHBOARD_OVERVIEW_CACHE_CONFIG,
  DASHBOARD_OVERVIEW_DEFAULTS,
  DASHBOARD_OVERVIEW_LIMITS,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-constants/manager-dashboard-overview.constants';
import { resolveDateWindow } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-domain/manager-dashboard-overview.domain';
import {
  DashboardOverviewInvalidDateRangeException,
  DashboardOverviewQueryFailedException,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-exceptions/manager-dashboard-overview.exceptions';
import { assembleDashboardOverviewStats } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-mappers/manager-dashboard-overview.mapper';
import { ManagerDashboardOverviewFinanceRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview-finance.repository';
import { ManagerDashboardOverviewListsRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview-lists.repository';
import { ManagerDashboardOverviewMetricsRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview-metrics.repository';

import type { DashboardOverviewStatsQueryDto } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-dto/manager-dashboard-overview-query.dto';
import type { ManagerDashboardOverviewStatsWire } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-types/manager-dashboard-overview.types';

/** Read-only overview service executing parallel scoped SQL queries (zero fake fallbacks). */
@Injectable()
export class ManagerDashboardOverviewQueryService {
  private readonly logger = new Logger(ManagerDashboardOverviewQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly redisCache: RedisCacheService,
    private readonly metricsRepo: ManagerDashboardOverviewMetricsRepository,
    private readonly financeRepo: ManagerDashboardOverviewFinanceRepository,
    private readonly listsRepo: ManagerDashboardOverviewListsRepository,
  ) {}

  /** Returns complete dashboard overview metrics scoped strictly to verified JWT (gymId, branchId). */
  async getStats(
    query: DashboardOverviewStatsQueryDto,
  ): Promise<ManagerDashboardOverviewStatsWire> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const range = query.range ?? 'this_month';
    const page = query.recentMembersPage ?? DASHBOARD_OVERVIEW_LIMITS.DEFAULT_RECENT_PAGE;
    const limit = query.recentMembersLimit ?? DASHBOARD_OVERVIEW_LIMITS.DEFAULT_RECENT_LIMIT;

    try {
      const scope = `${gymId}:${branchId}`;
      const searchHash = query.recentMembersSearch
        ? createHash('sha256').update(query.recentMembersSearch.trim().toLowerCase()).digest('hex').slice(0, 16)
        : 'all';
      const cacheKey = this.redisCache.buildKey(
        DASHBOARD_OVERVIEW_CACHE_CONFIG.NAMESPACE,
        scope,
        `${range}:${query.startDate ?? 'd'}:${query.endDate ?? 'd'}:${searchHash}:${page}:${limit}`,
      );
      const cached = await this.redisCache.get<ManagerDashboardOverviewStatsWire>(cacheKey);
      if (cached.status === 'HIT' && cached.value) return cached.value;

      const rawTz = await this.metricsRepo.findTenantTimezone(gymId);
      const safeTz = isValidIanaTimezone(rawTz) ? rawTz : DASHBOARD_OVERVIEW_DEFAULTS.TIMEZONE;
      const todayDate = formatDateInTimezone(new Date(), safeTz);
      const win = resolveDateWindow(range, todayDate, safeTz, query.startDate, query.endDate);
      if (!win) throw new DashboardOverviewInvalidDateRangeException();

      const [metrics, finance, lists] = await Promise.all([
        this.metricsRepo.fetchMetrics(gymId, branchId, win),
        this.financeRepo.fetchFinance(gymId, branchId, win),
        this.listsRepo.fetchLists(gymId, branchId, win, query.recentMembersSearch, page, limit),
      ]);
      const payload = assembleDashboardOverviewStats(metrics, finance, lists);
      await this.redisCache.set(cacheKey, payload, DASHBOARD_OVERVIEW_CACHE_CONFIG.TTL_SECONDS);
      return payload;
    } catch (error) {
      if (error instanceof DashboardOverviewInvalidDateRangeException) throw error;
      this.logger.error(
        `Dashboard overview failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new DashboardOverviewQueryFailedException();
    }
  }
}
