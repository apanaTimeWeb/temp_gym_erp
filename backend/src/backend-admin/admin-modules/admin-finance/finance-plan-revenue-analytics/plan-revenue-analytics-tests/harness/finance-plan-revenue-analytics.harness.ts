// RESPONSIBILITY: Offline 3-slot DI harness for unit-testing finance-plan-revenue-analytics without live DBs/Redis.
// FLOW: Jest spec -> createPlanRevenueHarness() -> stubs core services and read repository.

import { AdminFinancePlanRevenueAnalyticsQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-controllers/admin-finance-plan-revenue-analytics-query.controller';
import { AdminFinancePlanRevenueAnalyticsReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-repositories/admin-finance-plan-revenue-analytics-read.repository';
import { AdminFinancePlanRevenueAnalyticsQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-services/admin-finance-plan-revenue-analytics-query.service';

import type {
  PlanRevenueDateWindow,
  PlanRevenueRawRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-types/admin-finance-plan-revenue-analytics.types';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

export interface PlanRevenueHarness {
  readonly queryController: AdminFinancePlanRevenueAnalyticsQueryController;
  readonly queryService: AdminFinancePlanRevenueAnalyticsQueryService;
  readonly readRepo: {
    getTenantTimezone: jest.Mock<Promise<string>, [string]>;
    fetchPlanRevenueRows: jest.Mock<Promise<PlanRevenueRawRow[]>, [string, PlanRevenueDateWindow]>;
  };
  readonly redisCache: {
    buildKey: jest.Mock<string, [string, string, string]>;
    get: jest.Mock<Promise<{ status: 'HIT' | 'MISS'; value: unknown }>, [string]>;
    set: jest.Mock<Promise<void>, [string, unknown, number]>;
  };
}

export function createPlanRevenueHarness(gymId: string, requestId: string): PlanRevenueHarness {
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
    fetchPlanRevenueRows: jest.fn<Promise<PlanRevenueRawRow[]>, [string, PlanRevenueDateWindow]>(async () => []),
  };

  const queryService = new AdminFinancePlanRevenueAnalyticsQueryService(
    tenantContext,
    readRepo as unknown as AdminFinancePlanRevenueAnalyticsReadRepository,
    redisCache as unknown as RedisCacheService,
  );

  return {
    queryController: new AdminFinancePlanRevenueAnalyticsQueryController(queryService),
    queryService,
    readRepo,
    redisCache,
  };
}
