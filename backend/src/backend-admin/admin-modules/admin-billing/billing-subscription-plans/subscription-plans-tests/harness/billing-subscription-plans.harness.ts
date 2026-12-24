// RESPONSIBILITY: Offline 5-slot DI harness for unit-testing billing-subscription-plans without live MASTER_DB/Redis.
// FLOW: Jest spec -> createSubPlansHarness() -> stubs core services (per-call local hooks) and split repos.

import { AdminBillingSubscriptionPlansCommandController } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-controllers/admin-billing-subscription-plans-command.controller';
import { AdminBillingSubscriptionPlansQueryController } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-controllers/admin-billing-subscription-plans-query.controller';
import { AdminBillingSubscriptionPlansReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-repositories/admin-billing-subscription-plans-read.repository';
import { AdminBillingSubscriptionPlansWriteRepository } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-repositories/admin-billing-subscription-plans-write.repository';
import { AdminBillingSubscriptionPlansOrchestratorService } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-services/admin-billing-subscription-plans-orchestrator.service';
import { AdminBillingSubscriptionPlansQueryService } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-services/admin-billing-subscription-plans-query.service';

import type {
  SaasPlanAuditEventInput,
  SaasPlanCatalogRawRow,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-types/admin-billing-subscription-plans.types';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyResult, IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import type { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';
import type { DataSource, EntityManager } from 'typeorm';

export interface SubPlansHarness {
  readonly queryController: AdminBillingSubscriptionPlansQueryController;
  readonly commandController: AdminBillingSubscriptionPlansCommandController;
  readonly queryService: AdminBillingSubscriptionPlansQueryService;
  readonly orchestrator: AdminBillingSubscriptionPlansOrchestratorService;
  readonly readRepo: {
    listPublicActivePlans: jest.Mock<Promise<SaasPlanCatalogRawRow[]>, []>;
    findCurrentPlanIdForGym: jest.Mock<Promise<string | null>, [string]>;
  };
  readonly writeRepo: {
    existsPublicActivePlan: jest.Mock<Promise<boolean>, [EntityManager, string]>;
    hasPendingUpgradeRequest: jest.Mock<Promise<boolean>, [EntityManager, string]>;
    findCurrentPlanIdLocked: jest.Mock<Promise<string | null>, [EntityManager, string]>;
    insertUpgradeRequest: jest.Mock<Promise<void>, [EntityManager, Record<string, unknown>]>;
    recordEventAndAudit: jest.Mock<Promise<void>, [EntityManager, SaasPlanAuditEventInput]>;
  };
  readonly redisCache: {
    buildKey: jest.Mock<string, [string, string, string]>;
    get: jest.Mock<Promise<{ status: 'HIT' | 'MISS'; value: unknown }>, [string]>;
    set: jest.Mock<Promise<void>, [string, unknown, number]>;
  };
  readonly inserted: Record<string, unknown>[];
  readonly eventsAndAudits: SaasPlanAuditEventInput[];
}

export function createSubPlansHarness(gymId: string, requestId: string): SubPlansHarness {
  const cacheStore = new Map<string, unknown>();
  const replayCache = new Map<string, IdempotencyResult<Record<string, unknown>>>();
  const inserted: Record<string, unknown>[] = [];
  const eventsAndAudits: SaasPlanAuditEventInput[] = [];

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
    listPublicActivePlans: jest.fn<Promise<SaasPlanCatalogRawRow[]>, []>(async () => []),
    findCurrentPlanIdForGym: jest.fn<Promise<string | null>, [string]>(async () => null),
  };

  const writeRepo = {
    existsPublicActivePlan: jest.fn<Promise<boolean>, [EntityManager, string]>(async () => true),
    hasPendingUpgradeRequest: jest.fn<Promise<boolean>, [EntityManager, string]>(async () => false),
    findCurrentPlanIdLocked: jest.fn<Promise<string | null>, [EntityManager, string]>(async () => null),
    insertUpgradeRequest: jest.fn<Promise<void>, [EntityManager, Record<string, unknown>]>(async (_m, input) => {
      inserted.push(input);
    }),
    recordEventAndAudit: jest.fn<Promise<void>, [EntityManager, SaasPlanAuditEventInput]>(async (_m, input) => {
      eventsAndAudits.push(input);
    }),
  };

  const queryService = new AdminBillingSubscriptionPlansQueryService(
    tenantContext,
    readRepo as unknown as AdminBillingSubscriptionPlansReadRepository,
    redisCache as unknown as RedisCacheService,
  );
  const orchestrator = new AdminBillingSubscriptionPlansOrchestratorService(
    tenantContext,
    masterDb,
    unitOfWork,
    { executeOnce } as unknown as IdempotencyService,
    writeRepo as unknown as AdminBillingSubscriptionPlansWriteRepository,
    redisCache as unknown as RedisCacheService,
  );

  return {
    queryController: new AdminBillingSubscriptionPlansQueryController(queryService),
    commandController: new AdminBillingSubscriptionPlansCommandController(orchestrator),
    queryService,
    orchestrator,
    readRepo,
    writeRepo,
    redisCache,
    inserted,
    eventsAndAudits,
  };
}
