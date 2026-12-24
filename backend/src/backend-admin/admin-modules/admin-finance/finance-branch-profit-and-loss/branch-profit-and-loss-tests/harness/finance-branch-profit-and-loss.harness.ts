// RESPONSIBILITY: Offline 3-slot DI harness for unit-testing finance-branch-profit-and-loss without live DBs/Redis.
// FLOW: Jest spec -> createBranchPnlHarness() -> stubs core services and read repository.

import { AdminFinanceBranchProfitAndLossQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-controllers/admin-finance-branch-profit-and-loss-query.controller';
import { AdminFinanceBranchProfitAndLossReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-repositories/admin-finance-branch-profit-and-loss-read.repository';
import { AdminFinanceBranchProfitAndLossQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-services/admin-finance-branch-profit-and-loss-query.service';

import type {
  BranchPnlDateWindow,
  BranchPnlRawRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-types/admin-finance-branch-profit-and-loss.types';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

export interface BranchPnlHarness {
  readonly queryController: AdminFinanceBranchProfitAndLossQueryController;
  readonly queryService: AdminFinanceBranchProfitAndLossQueryService;
  readonly readRepo: {
    getTenantTimezone: jest.Mock<Promise<string>, [string]>;
    fetchBranchPnlRows: jest.Mock<Promise<BranchPnlRawRow[]>, [string, BranchPnlDateWindow]>;
  };
  readonly redisCache: {
    buildKey: jest.Mock<string, [string, string, string]>;
    get: jest.Mock<Promise<{ status: 'HIT' | 'MISS'; value: unknown }>, [string]>;
    set: jest.Mock<Promise<void>, [string, unknown, number]>;
  };
}

export function createBranchPnlHarness(gymId: string, requestId: string): BranchPnlHarness {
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
    fetchBranchPnlRows: jest.fn<Promise<BranchPnlRawRow[]>, [string, BranchPnlDateWindow]>(async () => []),
  };

  const queryService = new AdminFinanceBranchProfitAndLossQueryService(
    tenantContext,
    readRepo as unknown as AdminFinanceBranchProfitAndLossReadRepository,
    redisCache as unknown as RedisCacheService,
  );

  return {
    queryController: new AdminFinanceBranchProfitAndLossQueryController(queryService),
    queryService,
    readRepo,
    redisCache,
  };
}
