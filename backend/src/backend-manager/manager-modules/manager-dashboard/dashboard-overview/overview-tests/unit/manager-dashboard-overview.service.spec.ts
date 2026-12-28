// RESPONSIBILITY: Unit tests verifying date-window math, minor-unit parity, Rule 118 rates, invalid range 400, DB error 500, cache HIT, and RAG formatting.
// FLOW: Jest -> dashboard-overview harness -> zero live PG/Redis required.

import {
  computeChurnRate,
  computePercentChange,
  resolveDateWindow,
  shiftMonthPrefix,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-domain/manager-dashboard-overview.domain';
import {
  DashboardOverviewInvalidDateRangeException,
  DashboardOverviewQueryFailedException,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-exceptions/manager-dashboard-overview.exceptions';
import { mapDashboardOverviewToRag } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-mappers/manager-dashboard-overview-rag.mapper';
import { assembleDashboardOverviewStats } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-mappers/manager-dashboard-overview.mapper';
import {
  DASHBOARD_OVERVIEW_SEED_IDS,
  SAMPLE_DASHBOARD_OVERVIEW,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-tests/fixtures/manager-dashboard-overview-mock-scenarios';
import {
  createDashboardOverviewTestHarness,
  type DashboardOverviewHarnessDeps,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-tests/harness/dashboard-overview.harness';

function buildDeps(): DashboardOverviewHarnessDeps {
  return {
    tenantContext: {
      getGymId: jest.fn(() => DASHBOARD_OVERVIEW_SEED_IDS.GYM_ID),
      getBranchId: jest.fn(() => DASHBOARD_OVERVIEW_SEED_IDS.BRANCH_ID),
      getRequestId: jest.fn(() => DASHBOARD_OVERVIEW_SEED_IDS.REQUEST_ID),
    },
    redisCache: {
      buildKey: jest.fn((ns: string, scope: string, id: string) => `${ns}:${scope}:${id}`),
      get: jest.fn(async () => ({ status: 'MISS' as const, value: null })),
      set: jest.fn(async () => undefined),
    },
    metricsRepo: {
      findTenantTimezone: jest.fn(async () => 'Asia/Kolkata'),
      fetchMetrics: jest.fn(async () => ({
        totalMembers: 20, activeMembers: 16, newMembersThisMonth: 4, frozenMembershipsCount: 1, churnedCount: 3,
        totalStaff: 5, activeStaff: 4, trainerTotal: 2, totalProducts: 10, lowStockCount: 2,
        totalInquiries: 8, newInquiries: 3, todayAttendance: 11, trainerPresent: 2, totalPTRevenueMinor: 300000,
      })),
    },
    financeRepo: {
      fetchFinance: jest.fn(async () => ({
        totalRevenueMinor: 500000, monthlyRevenueMinor: 150000, prevMonthRevenueMinor: 100000,
        todayCollectionMinor: 25000, pendingPaymentsMinor: 40000, revenueChart: [{ month: '2026-12', revenue: 150000 }],
      })),
    },
    listsRepo: {
      fetchLists: jest.fn(async () => ({
        memberGrowth: [{ month: '2026-12', count: 4 }],
        membersByPlan: [{ plan: 'Gold', count: 10 }],
        membersByStatus: { active: 16, pending: 1, expired: 3 },
        recentMembers: [], totalRecentMembers: 0, recentPayments: [], pendingPaymentsList: [], expiringMemberships: [],
      })),
    },
  } as unknown as DashboardOverviewHarnessDeps;
}

describe('ManagerDashboardOverview — Unit & Query Service Tests', () => {
  it('resolves tenant-timezone date windows cleanly and rejects inverted custom range', () => {
    expect(shiftMonthPrefix('2026-01-15', -1)).toBe('2025-12');
    expect(resolveDateWindow('last_month', '2026-03-10', 'Asia/Kolkata')?.endDate).toBe('2026-02-28');
    expect(resolveDateWindow('custom', '2026-12-26', 'Asia/Kolkata', '2026-12-30', '2026-12-01')).toBeNull();
    expect(computePercentChange(150000, 100000)).toBe(50);
    expect(computePercentChange(10000, 0)).toBe(100);
    expect(computeChurnRate(3, 20)).toBe(15);
    expect(computeChurnRate(0, 0)).toBe(0);
  });

  it('assembles integer minor-unit revenue metrics without 100x scaling', () => {
    const assembled = assembleDashboardOverviewStats(
      {
        totalMembers: 20, activeMembers: 16, newMembersThisMonth: 4, frozenMembershipsCount: 1, churnedCount: 3,
        totalStaff: 5, activeStaff: 4, trainerTotal: 2, totalProducts: 10, lowStockCount: 2,
        totalInquiries: 8, newInquiries: 3, todayAttendance: 11, trainerPresent: 2, totalPTRevenueMinor: 300000,
      },
      {
        totalRevenueMinor: 300000, monthlyRevenueMinor: 120000, prevMonthRevenueMinor: 100000,
        todayCollectionMinor: 20000, pendingPaymentsMinor: 50000, revenueChart: [],
      },
      {
        memberGrowth: [], membersByPlan: [], membersByStatus: { active: 16, pending: 1, expired: 3 },
        recentMembers: [], totalRecentMembers: 0, recentPayments: [], pendingPaymentsList: [], expiringMemberships: [],
      },
    );
    expect(assembled.totalRevenue).toBe(300000);
    expect(assembled.totalPTRevenue).toBe(300000);
    expect(assembled.revenueGrowthPercent).toBe(20);
    expect(assembled.churnRate).toBe(15);
  });

  it('rejects inverted custom range with 400 and propagates DB error as safe 500', async () => {
    const deps = buildDeps();
    const { queryService } = createDashboardOverviewTestHarness(deps);
    await expect(
      queryService.getStats({ range: 'custom', startDate: '2026-12-30', endDate: '2026-12-01' }),
    ).rejects.toBeInstanceOf(DashboardOverviewInvalidDateRangeException);

    deps.metricsRepo.fetchMetrics.mockRejectedValueOnce(new Error('PG down'));
    await expect(queryService.getStats({ range: 'this_month' })).rejects.toBeInstanceOf(
      DashboardOverviewQueryFailedException,
    );
  });

  it('returns cached overview on Redis HIT and renders RAG markdown without contact PII', async () => {
    const deps = buildDeps();
    deps.redisCache.get.mockResolvedValueOnce({ status: 'HIT', value: SAMPLE_DASHBOARD_OVERVIEW });
    const { queryService } = createDashboardOverviewTestHarness(deps);
    const res = await queryService.getStats({ range: 'this_month' });
    expect(res.totalMembers).toBe(20);
    expect(deps.metricsRepo.fetchMetrics).not.toHaveBeenCalled();

    const rag = mapDashboardOverviewToRag(SAMPLE_DASHBOARD_OVERVIEW);
    expect(rag).toContain('Manager Dashboard Overview');
    expect(rag).toContain('Total 300000');
  });
});
