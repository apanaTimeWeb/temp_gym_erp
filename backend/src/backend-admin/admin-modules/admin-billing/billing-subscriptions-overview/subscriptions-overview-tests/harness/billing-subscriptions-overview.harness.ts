// RESPONSIBILITY: Offline 6-slot DI harness for unit-testing billing-subscriptions-overview without live DBs/Redis.
// FLOW: Jest spec -> createSubOverviewHarness() -> stubs core services (per-call local hooks) and split repos.

import { AdminBillingSubscriptionsOverviewCommandController } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-controllers/admin-billing-subscriptions-overview-command.controller';
import { AdminBillingSubscriptionsOverviewQueryController } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-controllers/admin-billing-subscriptions-overview-query.controller';
import { AdminBillingSubscriptionsOverviewReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-repositories/admin-billing-subscriptions-overview-read.repository';
import { AdminBillingSubscriptionsOverviewWriteRepository } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-repositories/admin-billing-subscriptions-overview-write.repository';
import { AdminBillingSubscriptionsOverviewOrchestratorService } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-services/admin-billing-subscriptions-overview-orchestrator.service';
import { AdminBillingSubscriptionsOverviewQueryService } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-services/admin-billing-subscriptions-overview-query.service';

import type {
  ActiveSubscriptionRawRow,
  LockedSubscriptionRow,
  SubOverviewAuditEventInput,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-types/admin-billing-subscriptions-overview.types';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyResult, IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import type { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';
import type { DataSource, EntityManager } from 'typeorm';

export interface SubOverviewHarness {
  readonly queryController: AdminBillingSubscriptionsOverviewQueryController;
  readonly commandController: AdminBillingSubscriptionsOverviewCommandController;
  readonly queryService: AdminBillingSubscriptionsOverviewQueryService;
  readonly orchestrator: AdminBillingSubscriptionsOverviewOrchestratorService;
  readonly readRepo: {
    findActiveSubscription: jest.Mock<Promise<ActiveSubscriptionRawRow | null>, [string]>;
    countInvoices: jest.Mock<Promise<number>, [string]>;
    countActiveTenantBranches: jest.Mock<Promise<number>, [string]>;
  };
  readonly writeRepo: {
    lockActiveSubscription: jest.Mock<Promise<LockedSubscriptionRow | null>, [EntityManager, string]>;
    setAutoRenew: jest.Mock<Promise<void>, [EntityManager, string, string, boolean]>;
    recordEventAndAudit: jest.Mock<Promise<void>, [EntityManager, SubOverviewAuditEventInput]>;
  };
  readonly redisCache: {
    buildKey: jest.Mock<string, [string, string, string]>;
    get: jest.Mock<Promise<{ status: 'HIT' | 'MISS'; value: unknown }>, [string]>;
    set: jest.Mock<Promise<void>, [string, unknown, number]>;
  };
  readonly eventsAndAudits: SubOverviewAuditEventInput[];
}

export function createSubOverviewHarness(gymId: string, requestId: string): SubOverviewHarness {
  const cacheStore = new Map<string, unknown>();
  const replayCache = new Map<string, IdempotencyResult<Record<string, unknown>>>();
  const eventsAndAudits: SubOverviewAuditEventInput[] = [];

  const tenantContext = {
    getGymId: jest.fn(() => gymId),
    getRequestId: jest.fn(() => requestId),
  } as unknown as TenantContextService;

  const masterDb = {
    getDataSource: jest.fn(async () => ({}) as DataSource),
  } as unknown as MasterDataSourceProvider;

  const unitOfWork = {
    execute: jest.fn(async <T>(_ds: DataSource, work: (s: { manager: EntityManager; onAfterCommit: (fn: () => Promise<void>) => void }) => Promise<T>): Promise<T> => {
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
    findActiveSubscription: jest.fn<Promise<ActiveSubscriptionRawRow | null>, [string]>(async () => null),
    countInvoices: jest.fn<Promise<number>, [string]>(async () => 0),
    countActiveTenantBranches: jest.fn<Promise<number>, [string]>(async () => 0),
  };

  const writeRepo = {
    lockActiveSubscription: jest.fn<Promise<LockedSubscriptionRow | null>, [EntityManager, string]>(async () => ({
      id: '66666666-6666-4666-8666-666666666661',
      auto_renew: true,
      status: 'ACTIVE',
    })),
    setAutoRenew: jest.fn<Promise<void>, [EntityManager, string, string, boolean]>(async () => undefined),
    recordEventAndAudit: jest.fn<Promise<void>, [EntityManager, SubOverviewAuditEventInput]>(async (_m, input) => {
      eventsAndAudits.push(input);
    }),
  };

  const queryService = new AdminBillingSubscriptionsOverviewQueryService(
    tenantContext,
    readRepo as unknown as AdminBillingSubscriptionsOverviewReadRepository,
    redisCache as unknown as RedisCacheService,
  );
  const orchestrator = new AdminBillingSubscriptionsOverviewOrchestratorService(
    tenantContext,
    masterDb,
    unitOfWork,
    { executeOnce } as unknown as IdempotencyService,
    writeRepo as unknown as AdminBillingSubscriptionsOverviewWriteRepository,
    redisCache as unknown as RedisCacheService,
  );

  return {
    queryController: new AdminBillingSubscriptionsOverviewQueryController(queryService),
    commandController: new AdminBillingSubscriptionsOverviewCommandController(orchestrator),
    queryService,
    orchestrator,
    readRepo,
    writeRepo,
    redisCache,
    eventsAndAudits,
  };
}
