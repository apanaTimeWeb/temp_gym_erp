// RESPONSIBILITY: Offline 6-slot DI harness for unit-testing billing-usage-analytics without live DBs/Redis.
// FLOW: Jest spec -> createUsageAnalyticsHarness() -> stubs core services (per-call local hooks) and split repos.

import { AdminBillingUsageAnalyticsCommandController } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-controllers/admin-billing-usage-analytics-command.controller';
import { AdminBillingUsageAnalyticsQueryController } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-controllers/admin-billing-usage-analytics-query.controller';
import { AdminBillingUsageAnalyticsReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-repositories/admin-billing-usage-analytics-read.repository';
import { AdminBillingUsageAnalyticsWriteRepository } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-repositories/admin-billing-usage-analytics-write.repository';
import { AdminBillingUsageAnalyticsOrchestratorService } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-services/admin-billing-usage-analytics-orchestrator.service';
import { AdminBillingUsageAnalyticsQueryService } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-services/admin-billing-usage-analytics-query.service';

import type {
  TenantResourceCounts,
  UsageAuditEventInput,
  UsageMeterRawRow,
  UsagePlanCatalogRawRow,
  UsagePlanTier,
  UsageSubscriptionRawRow,
} from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-types/admin-billing-usage-analytics.types';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyResult, IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import type { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';
import type { DataSource, EntityManager } from 'typeorm';

export interface UpgradeInsertRecord {
  readonly id: string;
  readonly gymId: string;
  readonly currentPlanId: string | null;
  readonly requestedPlanId: string;
  readonly requestedByUserId: string;
  readonly note: string;
}

export interface UsageAnalyticsHarness {
  readonly queryController: AdminBillingUsageAnalyticsQueryController;
  readonly commandController: AdminBillingUsageAnalyticsCommandController;
  readonly queryService: AdminBillingUsageAnalyticsQueryService;
  readonly orchestrator: AdminBillingUsageAnalyticsOrchestratorService;
  readonly readRepo: {
    findActiveSubscription: jest.Mock<Promise<UsageSubscriptionRawRow | null>, [string]>;
    fetchActivePlans: jest.Mock<Promise<UsagePlanCatalogRawRow[]>, []>;
    fetchUsageMeters: jest.Mock<Promise<UsageMeterRawRow[]>, [string]>;
    fetchTenantResourceCounts: jest.Mock<Promise<TenantResourceCounts>, [string]>;
  };
  readonly writeRepo: {
    findPublicPlanIdByTier: jest.Mock<Promise<string | null>, [EntityManager, UsagePlanTier]>;
    findCurrentPlanIdLocked: jest.Mock<Promise<string | null>, [EntityManager, string]>;
    hasPendingUpgradeRequest: jest.Mock<Promise<boolean>, [EntityManager, string]>;
    insertUpgradeRequest: jest.Mock<Promise<void>, [EntityManager, UpgradeInsertRecord]>;
    recordEventAndAudit: jest.Mock<Promise<void>, [EntityManager, UsageAuditEventInput]>;
  };
  readonly redisCache: {
    buildKey: jest.Mock<string, [string, string, string]>;
    get: jest.Mock<Promise<{ status: 'HIT' | 'MISS'; value: unknown }>, [string]>;
    set: jest.Mock<Promise<void>, [string, unknown, number]>;
  };
  readonly insertedUpgrades: UpgradeInsertRecord[];
  readonly eventsAndAudits: UsageAuditEventInput[];
}

export function createUsageAnalyticsHarness(gymId: string, requestId: string): UsageAnalyticsHarness {
  const cacheStore = new Map<string, unknown>();
  const replayCache = new Map<string, IdempotencyResult<Record<string, unknown>>>();
  const insertedUpgrades: UpgradeInsertRecord[] = [];
  const eventsAndAudits: UsageAuditEventInput[] = [];

  const tenantContext = {
    getGymId: jest.fn(() => gymId),
    getRequestId: jest.fn(() => requestId),
  } as unknown as TenantContextService;

  const masterDb = {
    getDataSource: jest.fn(async () => ({}) as DataSource),
  } as unknown as MasterDataSourceProvider;

  const unitOfWork = {
    execute: jest.fn(async <T>(
      _ds: DataSource,
      work: (s: { manager: EntityManager; onAfterCommit: (fn: () => Promise<void>) => void }) => Promise<T>,
    ): Promise<T> => {
      const hooks: Array<() => Promise<void>> = [];
      const result = await work({
        manager: {} as EntityManager,
        onAfterCommit: (fn: () => Promise<void>) => { hooks.push(fn); },
      });
      for (const hook of hooks) await hook();
      return result;
    }),
  } as unknown as UnitOfWorkService;

  const executeOnce = jest.fn(async <T extends Record<string, unknown>>(
    opts: { idempotencyKey?: string; endpoint: string; tenantScope: string },
    work: () => Promise<{ statusCode: number; body: T }>,
  ): Promise<IdempotencyResult<T>> => {
    const cacheKey = opts.idempotencyKey ? `${opts.tenantScope}:${opts.endpoint}:${opts.idempotencyKey}` : null;
    if (cacheKey && replayCache.has(cacheKey)) {
      const cached = replayCache.get(cacheKey)!;
      return { statusCode: cached.statusCode, body: cached.body as T, replayed: true };
    }
    const produced = await work();
    const stored: IdempotencyResult<T> = { statusCode: produced.statusCode, body: produced.body, replayed: false };
    if (cacheKey) replayCache.set(cacheKey, stored as IdempotencyResult<Record<string, unknown>>);
    return stored;
  });

  const redisCache = {
    buildKey: jest.fn<string, [string, string, string]>((ns, scope, key) => `${ns}:${scope}:${key}`),
    get: jest.fn<Promise<{ status: 'HIT' | 'MISS'; value: unknown }>, [string]>(async (key) => (
      cacheStore.has(key) ? { status: 'HIT', value: cacheStore.get(key) } : { status: 'MISS', value: null }
    )),
    set: jest.fn<Promise<void>, [string, unknown, number]>(async (key, value) => { cacheStore.set(key, value); }),
  };

  const readRepo = {
    findActiveSubscription: jest.fn<Promise<UsageSubscriptionRawRow | null>, [string]>(async () => null),
    fetchActivePlans: jest.fn<Promise<UsagePlanCatalogRawRow[]>, []>(async () => []),
    fetchUsageMeters: jest.fn<Promise<UsageMeterRawRow[]>, [string]>(async () => []),
    fetchTenantResourceCounts: jest.fn<Promise<TenantResourceCounts>, [string]>(async () => ({
      activeMembers: 0,
      staffCount: 0,
      branchCount: 0,
    })),
  };

  const writeRepo = {
    findPublicPlanIdByTier: jest.fn<Promise<string | null>, [EntityManager, UsagePlanTier]>(async () => '77777777-7777-4777-8777-777777777772'),
    findCurrentPlanIdLocked: jest.fn<Promise<string | null>, [EntityManager, string]>(async () => '77777777-7777-4777-8777-777777777771'),
    hasPendingUpgradeRequest: jest.fn<Promise<boolean>, [EntityManager, string]>(async () => false),
    insertUpgradeRequest: jest.fn<Promise<void>, [EntityManager, UpgradeInsertRecord]>(async (_m, input) => {
      insertedUpgrades.push(input);
    }),
    recordEventAndAudit: jest.fn<Promise<void>, [EntityManager, UsageAuditEventInput]>(async (_m, input) => {
      eventsAndAudits.push(input);
    }),
  };

  const queryService = new AdminBillingUsageAnalyticsQueryService(
    tenantContext,
    readRepo as unknown as AdminBillingUsageAnalyticsReadRepository,
    redisCache as unknown as RedisCacheService,
  );
  const orchestrator = new AdminBillingUsageAnalyticsOrchestratorService(
    tenantContext,
    masterDb,
    unitOfWork,
    { executeOnce } as unknown as IdempotencyService,
    writeRepo as unknown as AdminBillingUsageAnalyticsWriteRepository,
    redisCache as unknown as RedisCacheService,
  );

  return {
    queryController: new AdminBillingUsageAnalyticsQueryController(queryService),
    commandController: new AdminBillingUsageAnalyticsCommandController(orchestrator),
    queryService,
    orchestrator,
    readRepo,
    writeRepo,
    redisCache,
    insertedUpgrades,
    eventsAndAudits,
  };
}
