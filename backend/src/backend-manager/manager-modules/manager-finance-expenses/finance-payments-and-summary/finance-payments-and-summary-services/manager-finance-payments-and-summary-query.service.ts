// RESPONSIBILITY: Read-side service orchestrating payments list, member history, Rule 118 summary, and CSV/PDF export (Rules 0G, 12, 71, 109, 118).
// FLOW: QueryController -> QueryService -> PaymentsRepo / SummaryRepo -> Mapper -> Wire DTOs.

import { HttpException, Injectable, Logger } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { MANAGER_FINANCE_LIMITS } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-constants/manager-finance-payments-and-summary.constants';
import { resolveFinanceDateRange } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-domain/manager-finance-payments-and-summary.domain';
import {
  ManagerFinanceInvalidDateRangeException,
  ManagerFinancePdfExportUnavailableException,
  ManagerFinanceQueryFailedException,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-exceptions/manager-finance-payments-and-summary.exceptions';
import {
  buildPaymentsCsvDataUrl,
  mapDefaulterRowToWire,
  mapPaymentRowToWire,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-mappers/manager-finance-payments-and-summary.mapper';
import { ManagerFinancePaymentsAndSummaryPaymentsRepository } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-repositories/manager-finance-payments-and-summary-payments.repository';
import { ManagerFinancePaymentsAndSummarySummaryRepository } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-repositories/manager-finance-payments-and-summary-summary.repository';

import type {
  FinanceExportQueryDto,
  FinancePaymentsQueryDto,
  FinanceSummaryQueryDto,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-dto/manager-finance-payments-and-summary-query.dto';
import type {
  FinancePaymentWireData,
  FinancePaymentsListResult,
  FinanceSummaryWireData,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-types/manager-finance-payments-and-summary.types';

/** Read-only query service scoped strictly to verified JWT gymId + branchId. */
@Injectable()
export class ManagerFinancePaymentsAndSummaryQueryService {
  private readonly logger = new Logger(ManagerFinancePaymentsAndSummaryQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly paymentsRepo: ManagerFinancePaymentsAndSummaryPaymentsRepository,
    private readonly summaryRepo: ManagerFinancePaymentsAndSummarySummaryRepository,
  ) {}

  /** Returns filtered paginated payments with PaginationMeta. */
  async listPayments(query: FinancePaymentsQueryDto): Promise<FinancePaymentsListResult> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? MANAGER_FINANCE_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? MANAGER_FINANCE_LIMITS.DEFAULT_LIMIT;

    try {
      const timezone = await this.summaryRepo.findBusinessTimezone(gymId);
      const bounds = resolveFinanceDateRange(query.range ?? 'all', timezone, query.startDate, query.endDate);
      if (bounds.invalid) throw new ManagerFinanceInvalidDateRangeException();

      const { rows, total } = await this.paymentsRepo.findPaginated({
        gymId,
        branchId,
        search: query.search,
        status: query.status,
        method: query.method,
        dateFrom: bounds.from,
        dateTo: bounds.to,
        timezone,
        page,
        limit,
      });

      return {
        data: { payments: rows.map(mapPaymentRowToWire), total },
        meta: buildPaginationMeta(page, limit, total),
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(`Payments list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new ManagerFinanceQueryFailedException();
    }
  }

  /** Returns payment history for one member in caller branch scope. */
  async getPaymentsByMember(memberId: string): Promise<FinancePaymentWireData[]> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const rows = await this.paymentsRepo.findByMemberId(gymId, branchId, memberId);
      return rows.map(mapPaymentRowToWire);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(`Member payments failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new ManagerFinanceQueryFailedException();
    }
  }

  /** Computes Rule 118 net revenue summary, method breakdown, 6-month series & overdue accounts. */
  async getFinanceSummary(query: FinanceSummaryQueryDto): Promise<FinanceSummaryWireData> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const timezone = await this.summaryRepo.findBusinessTimezone(gymId);
      const bounds = resolveFinanceDateRange(query.range ?? 'all', timezone, query.startDate, query.endDate);
      if (bounds.invalid) throw new ManagerFinanceInvalidDateRangeException();

      const snap = await this.summaryRepo.fetchSummaryData(gymId, branchId, timezone, bounds.from, bounds.to);
      const netRevenue = snap.totalGrossMinor - snap.totalRefundsMinor;

      return {
        totalRevenue: netRevenue,
        monthlyRevenue: snap.monthlyGrossMinor - snap.monthlyRefundsMinor,
        pendingAmount: snap.pendingAmountMinor,
        totalPayments: snap.totalPayments,
        gstCollected: snap.gstCollectedMinor,
        totalRefunds: snap.totalRefundsMinor,
        netRevenue,
        revenueByMethod: snap.revenueByMethod,
        monthlyData: snap.monthlyData,
        defaulters: snap.defaulters.map((d) => mapDefaulterRowToWire(d, snap.todayDate)),
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(`Finance summary failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new ManagerFinanceQueryFailedException();
    }
  }

  /** Builds real server-generated CSV data URL; fails honestly (501) for unconfigured PDF export. */
  async exportPayments(query: FinanceExportQueryDto): Promise<{ url: string }> {
    const format = query.format ?? 'csv';
    if (format === 'pdf') {
      throw new ManagerFinancePdfExportUnavailableException();
    }
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const rows = await this.paymentsRepo.findForCsvExport(gymId, branchId);
      return { url: buildPaymentsCsvDataUrl(rows.map(mapPaymentRowToWire)) };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(`Finance export failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new ManagerFinanceQueryFailedException();
    }
  }
}
