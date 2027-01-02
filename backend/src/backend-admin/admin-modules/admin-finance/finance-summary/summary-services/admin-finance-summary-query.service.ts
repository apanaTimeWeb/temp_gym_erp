// RESPONSIBILITY: Read-only query service for GET /api/v1/admin/finance/summary with Redis caching and RAG projection.
// FLOW: QueryController -> QueryService -> RedisCacheService -> Read/Breakdown Repos -> Mapper/RAG.

import { Injectable, Logger } from '@nestjs/common';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  FIN_SUMMARY_CACHE_CONFIG,
  FIN_SUMMARY_DEFAULTS,
  FIN_SUMMARY_MESSAGES,
} from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-constants/admin-finance-summary.constants';
import {
  buildFinanceSummaryWindow,
  normalizeBranchFilter,
} from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-domain/admin-finance-summary.domain';
import {
  FinanceSummaryBranchNotFoundException,
  FinanceSummaryInvalidRangeException,
  FinanceSummaryQueryFailedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-exceptions/admin-finance-summary.exceptions';
import { formatFinanceSummaryAsRag } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-mappers/admin-finance-summary-rag.mapper';
import { mapFinanceSummaryData } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-mappers/admin-finance-summary.mapper';
import { AdminFinanceSummaryBreakdownRepository } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-repositories/admin-finance-summary-breakdown.repository';
import { AdminFinanceSummaryReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-repositories/admin-finance-summary-read.repository';

import type { FinanceSummaryQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-dto/admin-finance-summary.dto';
import type { FinanceSummaryResult } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-types/admin-finance-summary.types';

/** Read-only service returning Rule 118 P&L-aligned finance summary KPIs, methods, and series. */
@Injectable()
export class AdminFinanceSummaryQueryService {
  private readonly logger = new Logger(AdminFinanceSummaryQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminFinanceSummaryReadRepository,
    private readonly breakdownRepo: AdminFinanceSummaryBreakdownRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async getCacheVersion(gymId: string): Promise<string> {
    const key = this.redisCache.buildKey(FIN_SUMMARY_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    const hit = await this.redisCache.get<string>(key);
    return hit.status === CACHE_HEADER_VALUES.HIT && hit.value ? hit.value : 'v1';
  }

  async fetchSummary(query: FinanceSummaryQueryDto): Promise<FinanceSummaryResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const range = query.range ?? FIN_SUMMARY_DEFAULTS.DEFAULT_RANGE;
    const branchId = normalizeBranchFilter(query.branchId);
    try {
      const timezone = await this.readRepo.getTenantTimezone(gymId);
      const window = buildFinanceSummaryWindow(range, query.startDate, query.endDate, timezone);
      if (branchId) {
        const exists = await this.readRepo.existsBranch(gymId, branchId);
        if (!exists) throw new FinanceSummaryBranchNotFoundException();
      }
      const ver = await this.getCacheVersion(gymId);
      const cacheSuffix = `${ver}:${branchId ?? 'ALL'}:${range}:${window.periodStart ?? 'ALL'}:${window.periodEnd ?? 'ALL'}`;
      const cacheKey = this.redisCache.buildKey(FIN_SUMMARY_CACHE_CONFIG.NAMESPACE, gymId, cacheSuffix);
      const cached = await this.redisCache.get<FinanceSummaryResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const totals = await this.readRepo.fetchHeadlineTotals(gymId, window, branchId);
        const [byMethod, series] = await Promise.all([
          this.breakdownRepo.fetchRevenueByMethod(gymId, window, branchId, totals.currency),
          this.breakdownRepo.fetchTimeSeries(gymId, window, branchId, totals.currency),
        ]);
        payload = {
          success: true,
          message: FIN_SUMMARY_MESSAGES.SUMMARY_OK,
          data: mapFinanceSummaryData({ window, totals, byMethod, series }),
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, FIN_SUMMARY_CACHE_CONFIG.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatFinanceSummaryAsRag(payload.data);
      return { ...payload, requestId };
    } catch (error) {
      if (
        error instanceof FinanceSummaryInvalidRangeException ||
        error instanceof FinanceSummaryBranchNotFoundException
      ) {
        throw error;
      }
      this.logger.error(`Finance summary failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new FinanceSummaryQueryFailedException();
    }
  }
}
