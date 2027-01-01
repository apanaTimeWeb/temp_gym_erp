// RESPONSIBILITY: Offline 3-slot DI harness for unit-testing finance-revenue-report without live DBs/Redis.
// FLOW: Jest spec -> createRevenueReportHarness() -> stubs core services and 2 concern-split read repos.

import { AdminFinanceRevenueReportQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-controllers/admin-finance-revenue-report-query.controller';
import { AdminFinanceRevenueReportBreakdownRepository } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-repositories/admin-finance-revenue-report-breakdown.repository';
import { AdminFinanceRevenueReportReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-repositories/admin-finance-revenue-report-read.repository';
import { AdminFinanceRevenueReportQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-services/admin-finance-revenue-report-query.service';

import type {
  MonthlyRevenueRawRow,
  RevenueBranchRefView,
  RevenueByGymRawRow,
  RevenueByMethodRawRow,
  RevenueByPlanRawRow,
  RevenueDateWindow,
  RevenueKpisRawRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-types/admin-finance-revenue-report.types';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

export interface RevenueReportHarness {
  readonly queryController: AdminFinanceRevenueReportQueryController;
  readonly queryService: AdminFinanceRevenueReportQueryService;
  readonly readRepo: {
    getTenantTimezone: jest.Mock<Promise<string>, [string]>;
    existsBranch: jest.Mock<Promise<boolean>, [string, string]>;
    listBranchReferences: jest.Mock<Promise<RevenueBranchRefView[]>, [string]>;
    fetchRevenueByGym: jest.Mock<Promise<RevenueByGymRawRow[]>, [string, RevenueDateWindow, string | undefined]>;
    fetchOperationalKpis: jest.Mock<Promise<RevenueKpisRawRow>, [string, RevenueDateWindow, string | undefined]>;
  };
  readonly breakdownRepo: {
    fetchRevenueByMethod: jest.Mock<Promise<RevenueByMethodRawRow[]>, [string, RevenueDateWindow, string | undefined]>;
    fetchRevenueByPlan: jest.Mock<Promise<RevenueByPlanRawRow[]>, [string, RevenueDateWindow, string | undefined]>;
    fetchMonthlyRevenue: jest.Mock<Promise<MonthlyRevenueRawRow[]>, [string, RevenueDateWindow, string | undefined]>;
  };
  readonly redisCache: {
    buildKey: jest.Mock<string, [string, string, string]>;
    get: jest.Mock<Promise<{ status: 'HIT' | 'MISS'; value: unknown }>, [string]>;
    set: jest.Mock<Promise<void>, [string, unknown, number]>;
  };
}

export function createRevenueReportHarness(gymId: string, requestId: string): RevenueReportHarness {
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

  const readRepo = {
    getTenantTimezone: jest.fn<Promise<string>, [string]>(async () => 'Asia/Kolkata'),
    existsBranch: jest.fn<Promise<boolean>, [string, string]>(async () => true),
    listBranchReferences: jest.fn<Promise<RevenueBranchRefView[]>, [string]>(async () => []),
    fetchRevenueByGym: jest.fn<Promise<RevenueByGymRawRow[]>, [string, RevenueDateWindow, string | undefined]>(async () => []),
    fetchOperationalKpis: jest.fn<Promise<RevenueKpisRawRow>, [string, RevenueDateWindow, string | undefined]>(async () => ({
      currency: 'INR', totalMembers: 0, newMembers: 0, avgAttendanceRate: 0,
    })),
  };

  const breakdownRepo = {
    fetchRevenueByMethod: jest.fn<Promise<RevenueByMethodRawRow[]>, [string, RevenueDateWindow, string | undefined]>(async () => []),
    fetchRevenueByPlan: jest.fn<Promise<RevenueByPlanRawRow[]>, [string, RevenueDateWindow, string | undefined]>(async () => []),
    fetchMonthlyRevenue: jest.fn<Promise<MonthlyRevenueRawRow[]>, [string, RevenueDateWindow, string | undefined]>(async () => []),
  };

  const queryService = new AdminFinanceRevenueReportQueryService(
    tenantContext,
    readRepo as unknown as AdminFinanceRevenueReportReadRepository,
    breakdownRepo as unknown as AdminFinanceRevenueReportBreakdownRepository,
    redisCache as unknown as RedisCacheService,
  );

  return {
    queryController: new AdminFinanceRevenueReportQueryController(queryService),
    queryService,
    readRepo,
    breakdownRepo,
    redisCache,
  };
}
