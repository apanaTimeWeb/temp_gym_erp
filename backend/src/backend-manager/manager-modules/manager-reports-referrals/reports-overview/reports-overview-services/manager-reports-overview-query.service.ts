// RESPONSIBILITY: Read-side service assembling Rule 118 reports summary strictly inside JWT gym+branch scope (Rules 0G, 71, 109, 118).
// FLOW: QueryController -> QueryService -> FinanceRepo + OperationsRepo -> ReportSummaryWireData.

import { HttpException, Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import {
  classifyBranchStatus,
  resolveReportRange,
} from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-domain/manager-reports-overview.domain';
import {
  ReportsOverviewInvalidDateRangeException,
  ReportsOverviewQueryFailedException,
} from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-exceptions/manager-reports-overview.exceptions';
import { ManagerReportsOverviewFinanceRepository } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-repositories/manager-reports-overview-finance.repository';
import { ManagerReportsOverviewOperationsRepository } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-repositories/manager-reports-overview-operations.repository';

import type { ReportsSummaryQueryDto } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-dto/manager-reports-overview-query.dto';
import type { ReportSummaryWireData } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-types/manager-reports-overview.types';

/** Read-only query service orchestrating parallel finance and operations report aggregates. */
@Injectable()
export class ManagerReportsOverviewQueryService {
  private readonly logger = new Logger(ManagerReportsOverviewQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly financeRepo: ManagerReportsOverviewFinanceRepository,
    private readonly opsRepo: ManagerReportsOverviewOperationsRepository,
  ) {}

  /** Returns complete single-branch ReportSummary strictly from real DB aggregates. */
  async getSummary(query: ReportsSummaryQueryDto): Promise<ReportSummaryWireData> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const tz = await this.financeRepo.findBusinessTimezone(gymId);
      const win = resolveReportRange(query.range ?? 'this_month', tz, query.startDate, query.endDate);
      if (win.invalid) throw new ReportsOverviewInvalidDateRangeException();

      const [fin, ops] = await Promise.all([
        this.financeRepo.fetchFinance(gymId, branchId, tz, win.from, win.to, win.todayDate),
        this.opsRepo.fetchOperations(gymId, branchId, win.from, win.to, win.todayDate),
      ]);

      return {
        kpis: {
          totalRevenue: fin.totalRevenueMinor,
          totalMembers: ops.totalMembers,
          avgAttendanceRate: ops.avgAttendanceRate,
          totalExpenses: fin.totalExpensesMinor,
          netProfit: fin.totalRevenueMinor - fin.totalExpensesMinor,
          newMembersThisMonth: ops.newMembersThisMonth,
          churnRate: ops.churnRate,
          activeMembers: ops.activeMembers,
        },
        revenueData: fin.revenueData,
        attendanceData: ops.attendanceData,
        memberChurnData: ops.memberChurnData,
        expenseBreakdown: fin.expenseBreakdown,
        trainerPerformance: ops.trainerPerformance,
        branchComparisons: [
          {
            gymBranch: ops.branchName,
            monthlyRevenue: fin.monthlyRevenueMinor,
            activeMembers: ops.activeMembers,
            attendanceRate: ops.avgAttendanceRate,
            trainerUtilization: ops.trainerUtilization,
            isCurrentBranch: true,
            status: classifyBranchStatus(ops.avgAttendanceRate),
          },
        ],
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(`Reports summary failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new ReportsOverviewQueryFailedException();
    }
  }
}
