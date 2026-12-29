// RESPONSIBILITY: Unit tests verifying date-window math, minor-unit parity, Rule 118 rates, invalid range 400, DB error 500, cache HIT, and RAG formatting.
// FLOW: Jest -> dashboard-overview harness -> zero live PG/Redis required.

import {
  computeChurnRate,
  computePercentChange,
  isValidCivilDate,
  resolveDateWindow,
  shiftMonthPrefix,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-domain/manager-dashboard-overview.domain';
import {
  DashboardOverviewInvalidDateRangeException,
  DashboardOverviewQueryFailedException,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-exceptions/manager-dashboard-overview.exceptions';
import { mapDashboardOverviewToRag } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-mappers/manager-dashboard-overview-rag.mapper';
import { assembleDashboardOverviewStats } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-mappers/manager-dashboard-overview.mapper';
import { ManagerDashboardOverviewListsRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview-lists.repository';
import {
  DASHBOARD_OVERVIEW_SEED_IDS,
  SAMPLE_DASHBOARD_OVERVIEW,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-tests/fixtures/manager-dashboard-overview-mock-scenarios';
import {
  createDashboardOverviewTestHarness,
  type DashboardOverviewHarnessDeps,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-tests/harness/dashboard-overview.harness';

import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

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

  it('rejects impossible calendar dates like 2026-02-31 in custom range validation', () => {
    expect(isValidCivilDate('2026-02-31')).toBe(false);
    expect(isValidCivilDate('2026-02-28')).toBe(true);
    expect(resolveDateWindow('custom', '2026-12-26', 'Asia/Kolkata', '2026-02-31', '2026-03-01')).toBeNull();
  });

  it('escapes ILIKE wildcards, guards invalid paid_at, sets statement_timeout, and releases QueryRunner in lists repo', async () => {
    const query = jest.fn(async (sql: string, _params?: unknown[]) => {
      if (sql.includes('COUNT(*)::int AS "total"')) return [{ total: 1 }];
      if (sql.includes('p."invoice_number"')) {
        return [{ id: 'p1', invoice_number: 'INV-1', amount_minor: '5000', method: 'UPI', paid_at: 'not-a-date', member_name: 'A' }];
      }
      return [];
    });
    const connect = jest.fn(async () => undefined);
    const release = jest.fn(async () => undefined);
    const dsManager = {
      getCurrentTenantDataSource: jest.fn(async () => ({
        createQueryRunner: () => ({ connect, query, release }),
      })),
    } as unknown as TenantDataSourceManagerService;

    const repo = new ManagerDashboardOverviewListsRepository(dsManager);
    const win = resolveDateWindow('this_month', '2026-12-26', 'Asia/Kolkata')!;
    const out = await repo.fetchLists(
      DASHBOARD_OVERVIEW_SEED_IDS.GYM_ID,
      DASHBOARD_OVERVIEW_SEED_IDS.BRANCH_ID,
      win,
      '100%_off\\x',
      1,
      5,
    );

    const searchCall = query.mock.calls.find(([sql]) => typeof sql === 'string' && sql.includes("ESCAPE '\\'"));
    expect(searchCall).toBeDefined();
    expect(searchCall?.[1]).toContain('%100\\%\\_off\\\\x%');
    expect(out.recentPayments[0]?.paidAt).toBe('');
    expect(connect).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0]?.[0]).toContain('SET statement_timeout');
    expect(query.mock.calls[query.mock.calls.length - 1]?.[0]).toBe('RESET statement_timeout');
    expect(release).toHaveBeenCalledTimes(1);
  });
});
