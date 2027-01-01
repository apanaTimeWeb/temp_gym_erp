// RESPONSIBILITY: Read-only query service for GET /api/v1/admin/sales/membership-report with Redis cache & RAG.
// FLOW: QueryController -> QueryService -> RedisCacheService -> ReadRepository -> Mapper/RAG.

import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  SALES_MEM_REPORT_CACHE,
  SALES_MEM_REPORT_MESSAGES,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-constants/admin-sales-membership-report.constants';
import {
  buildSalesMemReportWindow,
  escapeIlikePattern,
  normalizeBranchFilter,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-domain/admin-sales-membership-report.domain';
import {
  SalesMemReportBranchNotFoundException,
  SalesMemReportInvalidRangeException,
  SalesMemReportQueryFailedException,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-exceptions/admin-sales-membership-report.exceptions';
import { formatSalesMemReportAsRag } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-mappers/admin-sales-membership-report-rag.mapper';
import { mapSalesMembershipReport } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-mappers/admin-sales-membership-report.mapper';
import { AdminSalesMembershipReportReadRepository } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-repositories/admin-sales-membership-report-read.repository';

import type { SalesMemReportQueryDto } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-dto/admin-sales-membership-report.dto';
import type { SalesMemReportResult } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-types/admin-sales-membership-report.types';

/** Read-only service returning per-plan membership receivables, receipts, renewals, and finalized refund totals. */
@Injectable()
export class AdminSalesMembershipReportQueryService {
  private readonly logger = new Logger(AdminSalesMembershipReportQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminSalesMembershipReportReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  async fetchMembershipReport(query: SalesMemReportQueryDto): Promise<SalesMemReportResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const branchId = normalizeBranchFilter(query.branchId);
    const ilikeSearch = escapeIlikePattern(query.search);

    try {
      const timezone = await this.readRepo.getTenantTimezone(gymId);
      const window = buildSalesMemReportWindow(query, timezone);
      if (branchId) {
        const exists = await this.readRepo.existsBranch(gymId, branchId);
        if (!exists) throw new SalesMemReportBranchNotFoundException();
      }
      const searchHash = query.search?.trim()
        ? createHash('sha256').update(query.search.trim().toLowerCase()).digest('hex').slice(0, 16)
        : 'all';
      const cacheKey = this.redisCache.buildKey(
        SALES_MEM_REPORT_CACHE.NAMESPACE,
        gymId,
        `${branchId ?? 'ALL'}:${window.range}:${window.startDate}:${window.endDate}:${searchHash}`,
      );
      const cached = await this.redisCache.get<SalesMemReportResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const [rows, refundSummary] = await Promise.all([
          this.readRepo.fetchPlanRows(gymId, window, branchId, ilikeSearch),
          this.readRepo.fetchRefundTotals(gymId, window, branchId),
        ]);
        payload = {
          success: true,
          message: SALES_MEM_REPORT_MESSAGES.REPORT_OK,
          data: mapSalesMembershipReport(rows, refundSummary),
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, SALES_MEM_REPORT_CACHE.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatSalesMemReportAsRag(payload.data);
      return { ...payload, requestId };
    } catch (error) {
      if (error instanceof SalesMemReportInvalidRangeException || error instanceof SalesMemReportBranchNotFoundException) {
        throw error;
      }
      this.logger.error(
        `Sales membership report failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new SalesMemReportQueryFailedException();
    }
  }
}
