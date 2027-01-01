// RESPONSIBILITY: Read-only query service for GET /api/v1/admin/hr/performance with Redis caching and RAG projection.
// FLOW: QueryController -> QueryService -> RedisCacheService -> ReadRepository -> Mapper/RAG.

import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  HR_PERF_CACHE_CONFIG,
  HR_PERF_DEFAULTS,
  HR_PERF_MESSAGES,
} from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-constants/admin-hr-performance-analytics.constants';
import {
  buildHrPerfWindow,
  normalizeBranchFilter,
} from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-domain/admin-hr-performance-analytics.domain';
import {
  HrPerfBranchNotFoundException,
  HrPerfQueryFailedException,
} from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-exceptions/admin-hr-performance-analytics.exceptions';
import { formatHrPerformanceAsRag } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-mappers/admin-hr-performance-analytics-rag.mapper';
import { mapStaffPerformanceRows } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-mappers/admin-hr-performance-analytics.mapper';
import { AdminHrPerformanceAnalyticsReadRepository } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-repositories/admin-hr-performance-analytics-read.repository';

import type { HrPerformanceQueryDto } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-dto/admin-hr-performance-analytics.dto';
import type { HrPerfResult } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-types/admin-hr-performance-analytics.types';

/** Read-only service returning honest staff performance metrics from TENANT_DB. */
@Injectable()
export class AdminHrPerformanceAnalyticsQueryService {
  private readonly logger = new Logger(AdminHrPerformanceAnalyticsQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminHrPerformanceAnalyticsReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  async fetchStaffPerformance(query: HrPerformanceQueryDto): Promise<HrPerfResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const period = query.period ?? HR_PERF_DEFAULTS.DEFAULT_PERIOD;
    const branchId = normalizeBranchFilter(query.branchId);
    const search = query.search?.trim() || undefined;
    const sortKey = query.sortKey ?? HR_PERF_DEFAULTS.DEFAULT_SORT_KEY;
    const sortDir = query.sortDir ?? HR_PERF_DEFAULTS.DEFAULT_SORT_DIR;
    try {
      const timezone = await this.readRepo.getTenantTimezone(gymId);
      const window = buildHrPerfWindow(period, timezone);
      if (branchId) {
        const exists = await this.readRepo.existsBranch(gymId, branchId);
        if (!exists) throw new HrPerfBranchNotFoundException();
      }
      const searchHash = search ? createHash('sha256').update(search).digest('hex').slice(0, 16) : 'ALL';
      const cacheKey = this.redisCache.buildKey(
        HR_PERF_CACHE_CONFIG.NAMESPACE,
        gymId,
        `${branchId ?? 'ALL'}:${period}:${window.startDate}:${window.endDate}:${searchHash}:${sortKey}:${sortDir}`,
      );
      const cached = await this.redisCache.get<HrPerfResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const rows = await this.readRepo.fetchStaffPerformance(gymId, window, { branchId, search, sortKey, sortDir });
        payload = {
          success: true,
          message: HR_PERF_MESSAGES.LIST_OK,
          data: mapStaffPerformanceRows(rows),
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, HR_PERF_CACHE_CONFIG.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatHrPerformanceAsRag(payload.data);
      return { ...payload, requestId };
    } catch (error) {
      if (error instanceof HrPerfBranchNotFoundException) throw error;
      this.logger.error(`HR performance failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new HrPerfQueryFailedException();
    }
  }
}
