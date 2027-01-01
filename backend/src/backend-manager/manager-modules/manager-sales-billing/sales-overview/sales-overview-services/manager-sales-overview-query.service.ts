// RESPONSIBILITY: Read-only orchestration service for sales-overview endpoints with strict tenant/branch scoping (Rules 15, 16, 71, 118).
// FLOW: QueryController -> QueryService -> TenantContext + Analytics/Memberships Repositories -> typed response / PaginationMeta.

import { HttpException, Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { MANAGER_SALES_OVERVIEW_LIMITS } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-constants/manager-sales-overview.constants';
import {
  normalizeMembershipFilter,
  resolveSalesDateRange,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-domain/manager-sales-overview.domain';
import {
  SalesOverviewInvalidDateRangeException,
  SalesOverviewQueryFailedException,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-exceptions/manager-sales-overview.exceptions';
import { ManagerSalesOverviewAnalyticsRepository } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-repositories/manager-sales-overview-analytics.repository';
import { ManagerSalesOverviewMembershipsRepository } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-repositories/manager-sales-overview-memberships.repository';

import type {
  SalesAllMembershipsQueryDto,
  SalesDateRangeQueryDto,
  SalesMembershipReportQueryDto,
  SalesPendingPaymentsQueryDto,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-dto/manager-sales-overview-query.dto';
import type {
  SalesAllMembershipsWireData,
  SalesMembershipReportWireData,
  SalesOverviewWireData,
  SalesPaginatedResult,
  SalesPendingPaymentsWireData,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-types/manager-sales-overview.types';
import type { PaginationMeta } from '@/core/types/pagination.types';

function buildMeta(total: number, page: number, limit: number): PaginationMeta {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  return { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 };
}

/** Coordinates tenant-scoped sales reporting and membership directory reads (never fakes zeros on DB error). */
@Injectable()
export class ManagerSalesOverviewQueryService {
  private readonly logger = new Logger(ManagerSalesOverviewQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly analyticsRepo: ManagerSalesOverviewAnalyticsRepository,
    private readonly membershipsRepo: ManagerSalesOverviewMembershipsRepository,
  ) {}

  /** Returns monthly net settled revenue, PAID storeRevenue, and newMembers series. */
  async getOverview(query: SalesDateRangeQueryDto): Promise<SalesOverviewWireData> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    try {
      const tz = await this.analyticsRepo.findBusinessTimezone(gymId);
      const hasExplicitRange = Boolean(query.range || query.startDate || query.endDate);
      const range = query.range ?? (query.startDate || query.endDate ? 'custom' : 'this_month');
      const bounds = resolveSalesDateRange(
        range,
        tz,
        query.startDate,
        query.endDate,
        new Date(),
        hasExplicitRange ? undefined : MANAGER_SALES_OVERVIEW_LIMITS.DEFAULT_MONTHS_WINDOW,
      );
      if (bounds.invalid) throw new SalesOverviewInvalidDateRangeException();
      return await this.analyticsRepo.fetchMonthlyOverview(gymId, branchId, tz, bounds.from, bounds.to);
    } catch (error) {
      return this.rethrowSafe('getOverview', error);
    }
  }

  /** Returns per-plan membership receivables/received/remaining/refunds with full-range totals and PaginationMeta. */
  async getMembershipReport(
    query: SalesMembershipReportQueryDto,
  ): Promise<SalesPaginatedResult<SalesMembershipReportWireData>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const page = query.page ?? MANAGER_SALES_OVERVIEW_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? MANAGER_SALES_OVERVIEW_LIMITS.DEFAULT_LIMIT;
    try {
      const tz = await this.analyticsRepo.findBusinessTimezone(gymId);
      const range = query.range ?? (query.startDate || query.endDate ? 'custom' : 'this_month');
      const bounds = resolveSalesDateRange(range, tz, query.startDate, query.endDate);
      if (bounds.invalid) throw new SalesOverviewInvalidDateRangeException();
      const data = await this.analyticsRepo.fetchMembershipReport(
        gymId,
        branchId,
        tz,
        bounds.from,
        bounds.to,
        query.search ?? '',
        page,
        limit,
      );
      return { data, meta: buildMeta(data.total, page, limit), message: 'Membership report fetched.' };
    } catch (error) {
      return this.rethrowSafe('getMembershipReport', error);
    }
  }

  /** Returns members with pending dues (`data.total` = monetary sum per FE §19, `data.totalCount` = row count). */
  async getPendingPayments(
    query: SalesPendingPaymentsQueryDto,
  ): Promise<SalesPaginatedResult<SalesPendingPaymentsWireData>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const page = query.page ?? MANAGER_SALES_OVERVIEW_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? MANAGER_SALES_OVERVIEW_LIMITS.DEFAULT_LIMIT;
    try {
      const tz = await this.analyticsRepo.findBusinessTimezone(gymId);
      const { todayDate } = resolveSalesDateRange('this_month', tz);
      const data = await this.membershipsRepo.fetchPendingPayments(
        gymId,
        branchId,
        tz,
        todayDate,
        query.search ?? '',
        page,
        limit,
      );
      return { data, meta: buildMeta(data.totalCount, page, limit), message: 'Pending payments fetched.' };
    } catch (error) {
      return this.rethrowSafe('getPendingPayments', error);
    }
  }

  /** Returns all memberships directory snapshots filtered by status, optional date range, and search. */
  async getAllMemberships(
    query: SalesAllMembershipsQueryDto,
  ): Promise<SalesPaginatedResult<SalesAllMembershipsWireData>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const page = query.page ?? MANAGER_SALES_OVERVIEW_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? MANAGER_SALES_OVERVIEW_LIMITS.DEFAULT_LIMIT;
    try {
      const tz = await this.analyticsRepo.findBusinessTimezone(gymId);
      const hasDateFilter = Boolean(query.range || query.startDate || query.endDate);
      const bounds = resolveSalesDateRange(
        query.range ?? (query.startDate || query.endDate ? 'custom' : 'this_month'),
        tz,
        query.startDate,
        query.endDate,
      );
      if (hasDateFilter && bounds.invalid) throw new SalesOverviewInvalidDateRangeException();
      const data = await this.membershipsRepo.fetchAllMemberships(
        gymId,
        branchId,
        tz,
        bounds.todayDate,
        normalizeMembershipFilter(query.membershipFilter),
        query.search ?? '',
        page,
        limit,
        hasDateFilter ? bounds.from : undefined,
        hasDateFilter ? bounds.to : undefined,
      );
      return { data, meta: buildMeta(data.total, page, limit), message: 'All memberships fetched.' };
    } catch (error) {
      return this.rethrowSafe('getAllMemberships', error);
    }
  }

  private rethrowSafe(op: string, error: unknown): never {
    if (error instanceof HttpException) throw error;
    const reqId = this.tenantContext.getRequestId();
    this.logger.error(`[sales-overview:${op}] requestId=${reqId} query failure`, error instanceof Error ? error.stack : undefined);
    throw new SalesOverviewQueryFailedException();
  }
}
