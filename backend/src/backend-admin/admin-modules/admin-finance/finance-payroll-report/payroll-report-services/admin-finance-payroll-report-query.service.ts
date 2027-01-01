// RESPONSIBILITY: Read-only query service for GET /api/v1/admin/reports/payroll and /branch-references with Redis caching and RAG projection.
// FLOW: QueryController -> QueryService -> RedisCacheService -> ReadRepository -> Mapper/RAG.

import { Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  PAYROLL_REPORT_CACHE_CONFIG,
  PAYROLL_REPORT_MESSAGES,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-constants/admin-finance-payroll-report.constants';
import { validatePayrollDateRange } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-domain/admin-finance-payroll-report.domain';
import {
  PayrollReportBranchNotFoundException,
  PayrollReportInvalidRangeException,
  PayrollReportQueryFailedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-exceptions/admin-finance-payroll-report.exceptions';
import { formatPayrollReportAsRag } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-mappers/admin-finance-payroll-report-rag.mapper';
import { mapPayrollSummaryRow } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-mappers/admin-finance-payroll-report.mapper';
import { AdminFinancePayrollReportReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-repositories/admin-finance-payroll-report-read.repository';

import type { PayrollReportQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-dto/admin-finance-payroll-report.dto';
import type {
  PayrollBranchRefsResult,
  PayrollReportResult,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-types/admin-finance-payroll-report.types';

/** Read-only service returning real payroll summary rows and branch lookup references. */
@Injectable()
export class AdminFinancePayrollReportQueryService {
  private readonly logger = new Logger(AdminFinancePayrollReportQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminFinancePayrollReportReadRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  async fetchPayrollReport(query: PayrollReportQueryDto): Promise<PayrollReportResult | string> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const { fromMonth, toMonth } = validatePayrollDateRange(query.from, query.to);
      if (query.branchId) {
        const exists = await this.readRepo.existsBranch(gymId, query.branchId);
        if (!exists) throw new PayrollReportBranchNotFoundException();
      }
      const cacheKey = this.redisCache.buildKey(
        PAYROLL_REPORT_CACHE_CONFIG.NAMESPACE,
        gymId,
        `${query.branchId ?? 'ALL'}:${query.from}:${query.to}`,
      );
      const cached = await this.redisCache.get<PayrollReportResult>(cacheKey);
      let payload = cached.status === 'HIT' ? cached.value : null;
      if (!payload) {
        const timezone = await this.readRepo.getTenantTimezone(gymId);
        const rawRows = await this.readRepo.fetchPayrollSummary(gymId, {
          from: query.from,
          to: query.to,
          fromMonth,
          toMonth,
          timezone,
          branchId: query.branchId,
        });
        payload = {
          success: true,
          message: PAYROLL_REPORT_MESSAGES.REPORT_OK,
          data: { payrollSummary: rawRows.map(mapPayrollSummaryRow) },
          requestId,
        };
        await this.redisCache.set(cacheKey, payload, PAYROLL_REPORT_CACHE_CONFIG.TTL_SECONDS);
      }
      if (query.format === 'rag') return formatPayrollReportAsRag(payload.data.payrollSummary);
      return { ...payload, requestId };
    } catch (error) {
      if (
        error instanceof PayrollReportInvalidRangeException ||
        error instanceof PayrollReportBranchNotFoundException
      ) {
        throw error;
      }
      this.logger.error(`Payroll report failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new PayrollReportQueryFailedException();
    }
  }

  async listBranchReferences(): Promise<PayrollBranchRefsResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const refs = await this.readRepo.listBranchReferences(gymId);
      return { success: true, message: PAYROLL_REPORT_MESSAGES.BRANCHES_OK, data: refs, requestId };
    } catch (error) {
      this.logger.error(`Payroll branch refs failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new PayrollReportQueryFailedException();
    }
  }
}
