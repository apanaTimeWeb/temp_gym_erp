// RESPONSIBILITY: Read-side service handling expense list, detail, and tenant-TZ stats queries (Rules 0G, 12, 71, 109, 118).
// FLOW: QueryController -> QueryService -> ReadRepository -> Mapper -> Wire DTO / PaginationMeta.

import { HttpException, Injectable, Logger } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { MANAGER_EXPENSE_BOUNDS } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-constants/manager-expense-register-and-reporting.constants';
import {
  resolveCurrentMonthBounds,
  resolveExpenseDateRange,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-domain/manager-expense-register-and-reporting.domain';
import {
  ManagerExpenseInvalidDateRangeException,
  ManagerExpenseNotFoundException,
  ManagerExpenseQueryFailedException,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-exceptions/manager-expense-register-and-reporting.exceptions';
import {
  mapExpenseRowToWire,
  mapExpenseStatsRowToWire,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-mappers/manager-expense-register-and-reporting.mapper';
import { ManagerExpenseRegisterAndReportingReadRepository } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-repositories/manager-expense-register-and-reporting-read.repository';

import type {
  ExpenseListQueryDto,
  ExpenseStatsQueryDto,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-dto/manager-expense-register-and-reporting-query.dto';
import type {
  ExpenseListQueryResult,
  ManagerExpenseStatsWireData,
  ManagerExpenseWireData,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-types/manager-expense-register-and-reporting.types';

/** Read-only query service scoped strictly to verified JWT gymId + branchId. */
@Injectable()
export class ManagerExpenseRegisterAndReportingQueryService {
  private readonly logger = new Logger(ManagerExpenseRegisterAndReportingQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerExpenseRegisterAndReportingReadRepository,
  ) {}

  /** Returns filtered, sorted, paginated expenses list plus PaginationMeta. */
  async listExpenses(query: ExpenseListQueryDto): Promise<ExpenseListQueryResult> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? MANAGER_EXPENSE_BOUNDS.DEFAULT_PAGE;
    const limit = query.limit ?? MANAGER_EXPENSE_BOUNDS.DEFAULT_LIMIT;

    try {
      const tz = await this.readRepo.findBusinessTimezone(gymId);
      const rangeBounds = resolveExpenseDateRange(query.range ?? 'all', tz, query.startDate, query.endDate);
      if (rangeBounds.invalid) throw new ManagerExpenseInvalidDateRangeException();

      const { rows, total } = await this.readRepo.findPaginated({
        gymId,
        branchId,
        status: query.status,
        category: query.category,
        search: query.search,
        dateFrom: rangeBounds.from,
        dateTo: rangeBounds.to,
        sortBy: query.sortBy ?? 'date',
        sortOrder: query.sortOrder ?? 'desc',
        page,
        limit,
      });

      return {
        data: {
          expenses: rows.map(mapExpenseRowToWire),
          total,
          page,
          limit,
        },
        meta: buildPaginationMeta(page, limit, total),
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(`Expenses list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new ManagerExpenseQueryFailedException();
    }
  }

  /** Returns one expense record or throws 404 when absent in caller scope. */
  async getExpenseById(id: string): Promise<ManagerExpenseWireData> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const row = await this.readRepo.findById(gymId, branchId, id);
      if (!row) throw new ManagerExpenseNotFoundException();
      return mapExpenseRowToWire(row);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(`Expense detail failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new ManagerExpenseQueryFailedException();
    }
  }

  /** Returns integer minor-unit stats anchored to tenant IANA business_timezone. */
  async getExpenseStats(query: ExpenseStatsQueryDto): Promise<ManagerExpenseStatsWireData> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const tz = await this.readRepo.findBusinessTimezone(gymId);
      const rangeBounds = resolveExpenseDateRange(query.range ?? 'all', tz, query.startDate, query.endDate);
      if (rangeBounds.invalid) throw new ManagerExpenseInvalidDateRangeException();

      const monthBounds = resolveCurrentMonthBounds(tz);
      const row = await this.readRepo.computeStats(
        {
          gymId,
          branchId,
          status: query.status,
          category: query.category,
          search: query.search,
          dateFrom: rangeBounds.from,
          dateTo: rangeBounds.to,
        },
        monthBounds.from,
        monthBounds.to,
      );
      return mapExpenseStatsRowToWire(row);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(`Expense stats failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new ManagerExpenseQueryFailedException();
    }
  }
}
