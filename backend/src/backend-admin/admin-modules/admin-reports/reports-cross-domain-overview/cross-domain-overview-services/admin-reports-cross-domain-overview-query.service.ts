// RESPONSIBILITY: Read-only query service for GET /api/v1/admin/reports/cross-domain/overview with Redis cache & RAG.
// FLOW: QueryController -> QueryService -> RedisCacheService -> ReadRepository -> Mapper/RAG.

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  CROSS_DOMAIN_CACHE_CONFIG,
  CROSS_DOMAIN_DEFAULTS,
  CROSS_DOMAIN_MESSAGES,
} from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-constants/admin-reports-cross-domain-overview.constants';
import {
  buildCrossDomainWindow,
  normalizeBranchFilter,
} from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-domain/admin-reports-cross-domain-overview.domain';
import {
  CrossDomainBranchNotFoundException,
  CrossDomainQueryFailedException,
} from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-exceptions/admin-reports-cross-domain-overview.exceptions';
import { formatCrossDomainOverviewAsRag } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-mappers/admin-reports-cross-domain-overview-rag.mapper';
import { mapCrossDomainOverview } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-mappers/admin-reports-cross-domain-overview.mapper';
import { AdminReportsCrossDomainOverviewReadRepository } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-repositories/admin-reports-cross-domain-overview-read.repository';

import type { CrossDomainOverviewQueryDto } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-dto/admin-reports-cross-domain-overview.dto';
import type { CrossDomainOverviewResult } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-types/admin-reports-cross-domain-overview.types';

/** Read-only service aggregating executive collections, attendance, growth, and branch benchmarks. */
@Injectable()
export class AdminReportsCrossDomainOverviewQueryService {
  private readonly logger = new Logger(AdminReportsCrossDomainOverviewQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminReportsCrossDomainOverviewReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  async fetchOverview(query: CrossDomainOverviewQueryDto): Promise<CrossDomainOverviewResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const months = query.months ?? CROSS_DOMAIN_DEFAULTS.DEFAULT_MONTHS;
    const branchId = normalizeBranchFilter(query.branchId);
    try {
      const timezone = await this.readRepo.getTenantTimezone(gymId);
      const window = buildCrossDomainWindow(months, timezone);
      if (branchId) {
        const exists = await this.readRepo.existsBranch(gymId, branchId);
        if (!exists) throw new CrossDomainBranchNotFoundException();
      }
      const cacheKey = this.redisCache.buildKey(
        CROSS_DOMAIN_CACHE_CONFIG.NAMESPACE,
        gymId,
        `${branchId ?? 'ALL'}:${window.months}:${window.startDate}:${window.endDate}`,
      );
      const cached = await this.redisCache.get<CrossDomainOverviewResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const [snapshot, monthly, branches] = await Promise.all([
          this.readRepo.fetchExecutiveSnapshot(gymId, window, branchId),
          this.readRepo.fetchMonthlyTrends(gymId, window, branchId),
          this.readRepo.fetchBranchBenchmarks(gymId, window, branchId),
        ]);
        payload = {
          success: true,
          message: CROSS_DOMAIN_MESSAGES.OVERVIEW_OK,
          data: mapCrossDomainOverview({ snapshot, monthly, branches }),
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, CROSS_DOMAIN_CACHE_CONFIG.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatCrossDomainOverviewAsRag(payload.data);
      return { ...payload, requestId };
    } catch (error) {
      if (error instanceof CrossDomainBranchNotFoundException) throw error;
      this.logger.error(`Cross-domain overview failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new CrossDomainQueryFailedException();
    }
  }
}
