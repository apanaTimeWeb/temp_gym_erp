// RESPONSIBILITY: Read-only query service for GET /api/v1/admin/dashboard/fetchDashboardStats with tenant-scoped Redis cache and local RAG projection.
// FLOW: QueryController -> QueryService -> RedisCacheService -> Counts/Finance/Activity Repos -> Mapper/RAG Mapper.

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  DASHBOARD_CACHE_CONFIG,
  DASHBOARD_MESSAGES,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-constants/admin-dashboard-overview.constants';
import { resolveDashboardWindow } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-domain/admin-dashboard-overview.domain';
import {
  DashboardBranchNotFoundException,
  DashboardInvalidRangeException,
  DashboardQueryFailedException,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-exceptions/admin-dashboard-overview.exceptions';
import { formatDashboardStatsAsRag } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-mappers/admin-dashboard-overview-rag.mapper';
import { mapDashboardStats } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-mappers/admin-dashboard-overview.mapper';
import { AdminDashboardOverviewActivityRepository } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-repositories/admin-dashboard-overview-activity.repository';
import { AdminDashboardOverviewCountsRepository } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-repositories/admin-dashboard-overview-counts.repository';
import { AdminDashboardOverviewFinanceRepository } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-repositories/admin-dashboard-overview-finance.repository';

import type { DashboardStatsQueryDto } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-dto/admin-dashboard-overview.dto';
import type { DashboardStatsResult } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-types/admin-dashboard-overview.types';

/** Read-only dashboard service coordinating real TENANT_DB operational & Rule 118 P&L aggregations. */
@Injectable()
export class AdminDashboardOverviewQueryService {
  private readonly logger = new Logger(AdminDashboardOverviewQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly countsRepo: AdminDashboardOverviewCountsRepository,
    private readonly financeRepo: AdminDashboardOverviewFinanceRepository,
    private readonly activityRepo: AdminDashboardOverviewActivityRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  async fetchDashboardStats(query: DashboardStatsQueryDto): Promise<DashboardStatsResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const range = query.range ?? 'this_month';
    const branchId = query.branchId;

    try {
      const timezone = await this.countsRepo.getTenantTimezone(gymId);
      const window = resolveDashboardWindow(range, timezone, query.startDate, query.endDate);

      if (branchId) {
        const exists = await this.countsRepo.existsBranch(gymId, branchId);
        if (!exists) throw new DashboardBranchNotFoundException();
      }

      const scopeKey = `${branchId ?? 'ALL'}:${range}:${window.startDate}:${window.endDate}`;
      const cacheKey = this.redisCache.buildKey(DASHBOARD_CACHE_CONFIG.NAMESPACE, gymId, scopeKey);
      const cached = await this.redisCache.get<DashboardStatsResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;

      if (!payload) {
        const [counts, finance, activity] = await Promise.all([
          this.countsRepo.fetchOperationalCounts(gymId, window, branchId),
          this.financeRepo.fetchFinanceTotals(gymId, window, branchId),
          this.activityRepo.fetchActivityBundle(gymId, window, branchId),
        ]);
        const [trends, branches] = await Promise.all([
          this.financeRepo.fetchMonthlyTrends(gymId, window, branchId, finance.currency),
          this.financeRepo.fetchBranchLeaderboard(gymId, window, branchId, finance.currency),
        ]);
        payload = {
          success: true,
          message: DASHBOARD_MESSAGES.STATS_OK,
          data: mapDashboardStats(counts, finance, trends, branches, activity),
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, DASHBOARD_CACHE_CONFIG.TTL_SECONDS);
      }

      if (query.format === 'rag') return formatDashboardStatsAsRag(payload.data);
      return { ...payload, requestId };
    } catch (error) {
      if (
        error instanceof DashboardInvalidRangeException ||
        error instanceof DashboardBranchNotFoundException
      ) {
        throw error;
      }
      this.logger.error(`Dashboard stats failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new DashboardQueryFailedException();
    }
  }
}
