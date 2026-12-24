// RESPONSIBILITY: Read-only query service for GET /api/v1/admin/reports/pnl{,/branch-references} with Redis caching and RAG projection.
// FLOW: QueryController -> QueryService -> RedisCacheService -> ReadRepository -> Mapper/RAG.

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  PNL_REPORT_CACHE_CONFIG,
  PNL_REPORT_MESSAGES,
} from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-constants/admin-finance-profit-and-loss-report.constants';
import { validatePnLDateRange } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-domain/admin-finance-profit-and-loss-report.domain';
import {
  PnLReportBranchNotFoundException,
  PnLReportInvalidRangeException,
  PnLReportQueryFailedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-exceptions/admin-finance-profit-and-loss-report.exceptions';
import { formatPnLReportAsRag } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-mappers/admin-finance-profit-and-loss-report-rag.mapper';
import { mapPnLReportData } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-mappers/admin-finance-profit-and-loss-report.mapper';
import { AdminFinanceProfitAndLossReportReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-repositories/admin-finance-profit-and-loss-report-read.repository';

import type { PnLReportQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-dto/admin-finance-profit-and-loss-report.dto';
import type {
  PnLBranchRefsResult,
  PnLReportResult,
} from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-types/admin-finance-profit-and-loss-report.types';

/** Read-only service returning Rule 118 P&L parity statements and branch references. */
@Injectable()
export class AdminFinanceProfitAndLossReportQueryService {
  private readonly logger = new Logger(AdminFinanceProfitAndLossReportQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminFinanceProfitAndLossReportReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  async fetchPnLReport(query: PnLReportQueryDto): Promise<PnLReportResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const { fromMonth, toMonth } = validatePnLDateRange(query.from, query.to);
      if (query.branchId) {
        const exists = await this.readRepo.existsBranch(gymId, query.branchId);
        if (!exists) throw new PnLReportBranchNotFoundException();
      }
      const cacheKey = this.redisCache.buildKey(
        PNL_REPORT_CACHE_CONFIG.NAMESPACE,
        gymId,
        `${query.branchId ?? 'ALL'}:${query.from}:${query.to}`,
      );
      const cached = await this.redisCache.get<PnLReportResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const timezone = await this.readRepo.getTenantTimezone(gymId);
        const rawRows = await this.readRepo.fetchPnLRows(gymId, {
          from: query.from,
          to: query.to,
          fromMonth,
          toMonth,
          timezone,
          branchId: query.branchId,
        });
        payload = {
          success: true,
          message: PNL_REPORT_MESSAGES.REPORT_OK,
          data: mapPnLReportData(rawRows),
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, PNL_REPORT_CACHE_CONFIG.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatPnLReportAsRag(payload.data);
      return { ...payload, requestId };
    } catch (error) {
      if (
        error instanceof PnLReportInvalidRangeException ||
        error instanceof PnLReportBranchNotFoundException
      ) {
        throw error;
      }
      this.logger.error(`P&L report failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new PnLReportQueryFailedException();
    }
  }

  async listBranchReferences(): Promise<PnLBranchRefsResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const refs = await this.readRepo.listBranchReferences(gymId);
      return { success: true, message: PNL_REPORT_MESSAGES.BRANCHES_OK, data: refs, requestId };
    } catch (error) {
      this.logger.error(`P&L branch refs failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new PnLReportQueryFailedException();
    }
  }
}
