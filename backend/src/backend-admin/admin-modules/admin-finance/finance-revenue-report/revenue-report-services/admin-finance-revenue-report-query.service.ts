// RESPONSIBILITY: Read-only query service for GET /api/v1/admin/reports/revenue{,/branch-references} with Redis caching and RAG projection.
// FLOW: QueryController -> QueryService -> RedisCacheService -> Read/Breakdown Repos -> Mapper/RAG.

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  REV_REPORT_CACHE_CONFIG,
  REV_REPORT_MESSAGES,
} from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-constants/admin-finance-revenue-report.constants';
import { buildRevenueDateWindow } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-domain/admin-finance-revenue-report.domain';
import {
  RevenueReportBranchNotFoundException,
  RevenueReportInvalidRangeException,
  RevenueReportQueryFailedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-exceptions/admin-finance-revenue-report.exceptions';
import { formatRevenueReportAsRag } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-mappers/admin-finance-revenue-report-rag.mapper';
import { mapRevenueReportData } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-mappers/admin-finance-revenue-report.mapper';
import { AdminFinanceRevenueReportBreakdownRepository } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-repositories/admin-finance-revenue-report-breakdown.repository';
import { AdminFinanceRevenueReportReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-repositories/admin-finance-revenue-report-read.repository';

import type { RevenueReportQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-dto/admin-finance-revenue-report.dto';
import type {
  RevenueBranchRefsResult,
  RevenueReportResult,
} from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-types/admin-finance-revenue-report.types';

/** Read-only service returning Rule 118 P&L parity revenue report and branch references. */
@Injectable()
export class AdminFinanceRevenueReportQueryService {
  private readonly logger = new Logger(AdminFinanceRevenueReportQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminFinanceRevenueReportReadRepository,
    private readonly breakdownRepo: AdminFinanceRevenueReportBreakdownRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  async fetchRevenueReport(query: RevenueReportQueryDto): Promise<RevenueReportResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const timezone = await this.readRepo.getTenantTimezone(gymId);
      const window = buildRevenueDateWindow(query.from, query.to, timezone);
      if (query.branchId) {
        const exists = await this.readRepo.existsBranch(gymId, query.branchId);
        if (!exists) throw new RevenueReportBranchNotFoundException();
      }
      const cacheKey = this.redisCache.buildKey(
        REV_REPORT_CACHE_CONFIG.NAMESPACE,
        gymId,
        `${query.branchId ?? 'ALL'}:${query.from}:${query.to}`,
      );
      const cached = await this.redisCache.get<RevenueReportResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const [byGym, kpis, byMethod, byPlan, monthly] = await Promise.all([
          this.readRepo.fetchRevenueByGym(gymId, window, query.branchId),
          this.readRepo.fetchOperationalKpis(gymId, window, query.branchId),
          this.breakdownRepo.fetchRevenueByMethod(gymId, window, query.branchId),
          this.breakdownRepo.fetchRevenueByPlan(gymId, window, query.branchId),
          this.breakdownRepo.fetchMonthlyRevenue(gymId, window, query.branchId),
        ]);
        payload = {
          success: true,
          message: REV_REPORT_MESSAGES.REPORT_OK,
          data: mapRevenueReportData({ byGym, byMethod, byPlan, monthly, kpis }),
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, REV_REPORT_CACHE_CONFIG.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatRevenueReportAsRag(payload.data);
      return { ...payload, requestId };
    } catch (error) {
      if (
        error instanceof RevenueReportInvalidRangeException ||
        error instanceof RevenueReportBranchNotFoundException
      ) {
        throw error;
      }
      this.logger.error(`Revenue report failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new RevenueReportQueryFailedException();
    }
  }

  async listBranchReferences(): Promise<RevenueBranchRefsResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const refs = await this.readRepo.listBranchReferences(gymId);
      return { success: true, message: REV_REPORT_MESSAGES.BRANCHES_OK, data: refs, requestId };
    } catch (error) {
      this.logger.error(`Revenue branch refs failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new RevenueReportQueryFailedException();
    }
  }
}
