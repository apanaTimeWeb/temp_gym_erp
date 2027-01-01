// RESPONSIBILITY: Unit tests verifying Rule 118 P&L math, single-branch comparison isolation, inverted range, export 409 conflict, and DB error bubbling.
// FLOW: Jest -> createReportsOverviewTestHarness -> verifies happy, error, and security branches.

import { UserRole } from '@/core/constants/auth.roles.constants';

import { isValidReportCivilDate } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-domain/manager-reports-overview.domain';
import {
  ReportsOverviewExportConflictException,
  ReportsOverviewInvalidDateRangeException,
  ReportsOverviewQueryFailedException,
  ReportsOverviewUnauthenticatedException,
} from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-exceptions/manager-reports-overview.exceptions';
import { REPORTS_OVERVIEW_SEED_IDS } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-tests/fixtures/manager-reports-overview-mock-scenarios';
import {
  createReportsOverviewTestHarness,
  type ReportsOverviewHarnessDeps,
} from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-tests/harness/reports-overview.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = {
  userId: REPORTS_OVERVIEW_SEED_IDS.USER_ID,
  role: UserRole.MANAGER,
  deviceSessionId: REPORTS_OVERVIEW_SEED_IDS.SESSION_ID,
  permVersion: 1,
};

function buildHarness(): { deps: ReportsOverviewHarnessDeps; harness: ReturnType<typeof createReportsOverviewTestHarness> } {
  const deps: ReportsOverviewHarnessDeps = {
    tenantContext: {
      getGymId: jest.fn().mockReturnValue(REPORTS_OVERVIEW_SEED_IDS.GYM_ID),
      getBranchId: jest.fn().mockReturnValue(REPORTS_OVERVIEW_SEED_IDS.BRANCH_ID),
      getRequestId: jest.fn().mockReturnValue(REPORTS_OVERVIEW_SEED_IDS.REQUEST_ID),
    },
    financeRepo: {
      findBusinessTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
      fetchFinance: jest.fn(),
    } as unknown as ReportsOverviewHarnessDeps['financeRepo'],
    opsRepo: {
      fetchOperations: jest.fn(),
    } as unknown as ReportsOverviewHarnessDeps['opsRepo'],
  };
  return { deps, harness: createReportsOverviewTestHarness(deps) };
}

describe('ManagerReportsOverview — Service & Controller Unit Tests', () => {
  it('assembles Rule 118 net profit (revenue - approved expenses) and single-branch comparison', async () => {
    const { deps, harness } = buildHarness();
    deps.financeRepo.fetchFinance.mockResolvedValue({
      todayDate: '2026-12-26',
      totalRevenueMinor: 500000,
      monthlyRevenueMinor: 300000,
      totalExpensesMinor: 650000,
      revenueData: [{ month: '2026-12', revenue: 300000, expenses: 650000, profit: -350000 }],
      expenseBreakdown: [{ category: 'Rent', amount: 650000, percentage: 100 }],
    });
    deps.opsRepo.fetchOperations.mockResolvedValue({
      branchName: 'Koregaon Park',
      totalMembers: 40,
      activeMembers: 35,
      newMembersThisMonth: 5,
      churnRate: 5,
      avgAttendanceRate: 80,
      attendanceData: [{ date: '2026-12-26', present: 28, absent: 7, rate: 80 }],
      memberChurnData: [{ month: '2026-12', newMembers: 5, churned: 2, active: 35 }],
      trainerPerformance: [],
      trainerUtilization: 50,
    });

    const summary = await harness.queryController.fetchSummary(ACTOR, { range: 'this_month' });
    expect(summary.kpis.netProfit).toBe(-150000);
    expect(summary.branchComparisons).toHaveLength(1);
    expect(summary.branchComparisons[0]?.isCurrentBranch).toBe(true);
    expect(summary.branchComparisons[0]?.status).toBe('EXCELLING');
  });

  it('throws 401 without actor, 400 on inverted range, 500 on DB failure, and 409 on export CONTRACT_CONFLICT', async () => {
    const { deps, harness } = buildHarness();
    await expect(harness.queryController.fetchSummary(undefined, {})).rejects.toThrow(ReportsOverviewUnauthenticatedException);
    await expect(harness.queryService.getSummary({ range: 'custom', startDate: '2026-12-31', endDate: '2026-12-01' })).rejects.toThrow(ReportsOverviewInvalidDateRangeException);
    await expect(harness.queryService.getSummary({ range: 'custom', startDate: '2026-02-31', endDate: '2026-03-10' })).rejects.toThrow(ReportsOverviewInvalidDateRangeException);
    expect(isValidReportCivilDate('2026-02-31')).toBe(false);
    expect(isValidReportCivilDate('2026-12-31')).toBe(true);

    deps.financeRepo.fetchFinance.mockRejectedValue(new Error('PG down'));
    await expect(harness.queryService.getSummary({ range: 'this_month' })).rejects.toThrow(ReportsOverviewQueryFailedException);

    expect(() =>
      harness.commandController.requestExport(ACTOR, {
        dataType: 'Members',
        format: 'CSV',
        targetGym: 'Koregaon Park',
        fromDate: '2026-12-01',
        toDate: '2026-12-31',
      }),
    ).toThrow(ReportsOverviewExportConflictException);
  });
});
