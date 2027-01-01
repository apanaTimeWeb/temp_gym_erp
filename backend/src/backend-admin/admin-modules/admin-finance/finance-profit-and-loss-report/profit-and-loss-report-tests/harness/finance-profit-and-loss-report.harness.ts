// RESPONSIBILITY: Offline 3-slot DI harness for unit-testing finance-profit-and-loss-report without live DBs/Redis.
// FLOW: Jest spec -> createPnLReportHarness() -> stubs core services and read repository.

import { AdminFinanceProfitAndLossReportQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-controllers/admin-finance-profit-and-loss-report-query.controller';
import { AdminFinanceProfitAndLossReportReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-repositories/admin-finance-profit-and-loss-report-read.repository';
import { AdminFinanceProfitAndLossReportQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-services/admin-finance-profit-and-loss-report-query.service';

import type {
  PnLBranchRefView,
  PnLReportRawRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-types/admin-finance-profit-and-loss-report.types';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

export interface PnLReportHarness {
  readonly queryController: AdminFinanceProfitAndLossReportQueryController;
  readonly queryService: AdminFinanceProfitAndLossReportQueryService;
  readonly readRepo: {
    getTenantTimezone: jest.Mock<Promise<string>, [string]>;
    existsBranch: jest.Mock<Promise<boolean>, [string, string]>;
    listBranchReferences: jest.Mock<Promise<PnLBranchRefView[]>, [string]>;
    fetchPnLRows: jest.Mock<
      Promise<PnLReportRawRow[]>,
      [string, { from: string; to: string; fromMonth: string; toMonth: string; timezone: string; branchId?: string }]
    >;
  };
  readonly redisCache: {
    buildKey: jest.Mock<string, [string, string, string]>;
    get: jest.Mock<Promise<{ status: 'HIT' | 'MISS'; value: unknown }>, [string]>;
    set: jest.Mock<Promise<void>, [string, unknown, number]>;
  };
}

export function createPnLReportHarness(gymId: string, requestId: string): PnLReportHarness {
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
    listBranchReferences: jest.fn<Promise<PnLBranchRefView[]>, [string]>(async () => []),
    fetchPnLRows: jest.fn<
      Promise<PnLReportRawRow[]>,
      [string, { from: string; to: string; fromMonth: string; toMonth: string; timezone: string; branchId?: string }]
    >(async () => []),
  };

  const queryService = new AdminFinanceProfitAndLossReportQueryService(
    tenantContext,
    readRepo as unknown as AdminFinanceProfitAndLossReportReadRepository,
    redisCache as unknown as RedisCacheService,
  );

  return {
    queryController: new AdminFinanceProfitAndLossReportQueryController(queryService),
    queryService,
    readRepo,
    redisCache,
  };
}
