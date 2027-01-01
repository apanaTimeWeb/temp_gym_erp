// RESPONSIBILITY: Offline 3-slot DI harness for unit-testing dashboard-overview without live DBs/Redis.
// FLOW: Jest spec -> createDashboardOverviewHarness() -> stubs core services and 3 concern-split read repos.

import { AdminDashboardOverviewQueryController } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-controllers/admin-dashboard-overview-query.controller';
import { AdminDashboardOverviewActivityRepository } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-repositories/admin-dashboard-overview-activity.repository';
import { AdminDashboardOverviewCountsRepository } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-repositories/admin-dashboard-overview-counts.repository';
import { AdminDashboardOverviewFinanceRepository } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-repositories/admin-dashboard-overview-finance.repository';
import { AdminDashboardOverviewQueryService } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-services/admin-dashboard-overview-query.service';

import type {
  DashboardActivityBundle,
  DashboardBranchPerfRow,
  DashboardCountsRow,
  DashboardFinanceTotalsRow,
  DashboardMonthlyTrendRow,
  ResolvedDashboardWindow,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-types/admin-dashboard-overview.types';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

export interface DashboardOverviewHarness {
  readonly queryController: AdminDashboardOverviewQueryController;
  readonly queryService: AdminDashboardOverviewQueryService;
  readonly countsRepo: {
    getTenantTimezone: jest.Mock<Promise<string>, [string]>;
    existsBranch: jest.Mock<Promise<boolean>, [string, string]>;
    fetchOperationalCounts: jest.Mock<Promise<DashboardCountsRow>, [string, ResolvedDashboardWindow, string | undefined]>;
  };
  readonly financeRepo: {
    fetchFinanceTotals: jest.Mock<Promise<DashboardFinanceTotalsRow>, [string, ResolvedDashboardWindow, string | undefined]>;
    fetchMonthlyTrends: jest.Mock<Promise<DashboardMonthlyTrendRow[]>, [string, ResolvedDashboardWindow, string | undefined]>;
    fetchBranchLeaderboard: jest.Mock<Promise<DashboardBranchPerfRow[]>, [string, ResolvedDashboardWindow, string | undefined]>;
  };
  readonly activityRepo: {
    fetchActivityBundle: jest.Mock<Promise<DashboardActivityBundle>, [string, ResolvedDashboardWindow, string | undefined]>;
  };
  readonly redisCache: {
    buildKey: jest.Mock<string, [string, string, string]>;
    get: jest.Mock<Promise<{ status: 'HIT' | 'MISS'; value: unknown }>, [string]>;
    set: jest.Mock<Promise<void>, [string, unknown, number]>;
  };
}

export function createDashboardOverviewHarness(gymId: string, requestId: string): DashboardOverviewHarness {
  const cacheStore = new Map<string, unknown>();

  const tenantContext = {
    getGymId: jest.fn(() => gymId),
    getRequestId: jest.fn(() => requestId),
  } as unknown as TenantContextService;

  const redisCache = {
    buildKey: jest.fn<string, [string, string, string]>((ns, scope, key) => `${ns}:${scope}:${key}`),
    get: jest.fn<Promise<{ status: 'HIT' | 'MISS'; value: unknown }>, [string]>(async (key) => (
      cacheStore.has(key) ? { status: 'HIT', value: cacheStore.get(key) } : { status: 'MISS', value: null }
    )),
    set: jest.fn<Promise<void>, [string, unknown, number]>(async (key, value) => { cacheStore.set(key, value); }),
  };

  const countsRepo = {
    getTenantTimezone: jest.fn<Promise<string>, [string]>(async () => 'Asia/Kolkata'),
    existsBranch: jest.fn<Promise<boolean>, [string, string]>(async () => true),
    fetchOperationalCounts: jest.fn<Promise<DashboardCountsRow>, [string, ResolvedDashboardWindow, string | undefined]>(async () => ({
      totalMembers: 0,
      activeMembers: 0,
      expiredMembers: 0,
      pendingMembers: 0,
      newMembersInPeriod: 0,
      totalStaff: 0,
      activeStaff: 0,
      totalProducts: 0,
      lowStockCount: 0,
      totalInquiries: 0,
      newInquiries: 0,
      totalInquiriesOpen: 0,
      totalSubsInPeriod: 0,
      cancelledSubsInPeriod: 0,
      retainedSubsCount: 0,
      renewalsPending: 0,
    })),
  };

  const financeRepo = {
    fetchFinanceTotals: jest.fn<Promise<DashboardFinanceTotalsRow>, [string, ResolvedDashboardWindow, string | undefined]>(async () => ({
      currency: 'INR',
      hasMixedCurrencies: false,
      currencyTotals: [],
      grossRevenueMinor: '0',
      refundsMinor: '0',
      expensesMinor: '0',
      periodGrossRevenueMinor: '0',
      periodRefundsMinor: '0',
      periodExpensesMinor: '0',
      pendingPaymentsMinor: '0',
    })),
    fetchMonthlyTrends: jest.fn<Promise<DashboardMonthlyTrendRow[]>, [string, ResolvedDashboardWindow, string | undefined]>(async () => []),
    fetchBranchLeaderboard: jest.fn<Promise<DashboardBranchPerfRow[]>, [string, ResolvedDashboardWindow, string | undefined]>(async () => []),
  };

  const activityRepo = {
    fetchActivityBundle: jest.fn<Promise<DashboardActivityBundle>, [string, ResolvedDashboardWindow, string | undefined]>(async () => ({
      membersByPlan: [],
      todayAttendance: 0,
      avgAttendance: 0,
      expiringThisWeek: 0,
      expiringMemberships: [],
      attendanceTrend: [],
      systemAlerts: [],
    })),
  };

  const queryService = new AdminDashboardOverviewQueryService(
    tenantContext,
    countsRepo as unknown as AdminDashboardOverviewCountsRepository,
    financeRepo as unknown as AdminDashboardOverviewFinanceRepository,
    activityRepo as unknown as AdminDashboardOverviewActivityRepository,
    redisCache as unknown as RedisCacheService,
  );

  return {
    queryController: new AdminDashboardOverviewQueryController(queryService),
    queryService,
    countsRepo,
    financeRepo,
    activityRepo,
    redisCache,
  };
}
