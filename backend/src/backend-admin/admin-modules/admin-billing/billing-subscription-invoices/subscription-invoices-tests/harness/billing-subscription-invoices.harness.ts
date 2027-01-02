// RESPONSIBILITY: Offline 3-slot DI harness for unit-testing billing-subscription-invoices without live MASTER_DB/Redis.
// FLOW: Jest spec -> createSubInvoicesHarness() -> stubs TenantContext, RedisCache (CacheLookupResult), ReadRepo.

import { AdminBillingSubscriptionInvoicesQueryController } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-controllers/admin-billing-subscription-invoices-query.controller';
import { AdminBillingSubscriptionInvoicesReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-repositories/admin-billing-subscription-invoices-read.repository';
import { AdminBillingSubscriptionInvoicesQueryService } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-services/admin-billing-subscription-invoices-query.service';

import type {
  SubscriptionInvoiceRawRow,
  SubscriptionInvoiceStatus,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-types/admin-billing-subscription-invoices.types';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

export interface SubInvoicesHarness {
  readonly controller: AdminBillingSubscriptionInvoicesQueryController;
  readonly service: AdminBillingSubscriptionInvoicesQueryService;
  readonly readRepo: {
    findInvoices: jest.Mock<
      Promise<{ rows: SubscriptionInvoiceRawRow[]; total: number }>,
      [{ readonly gymId: string; readonly status: SubscriptionInvoiceStatus | null; readonly page: number; readonly limit: number }]
    >;
    findInvoiceById: jest.Mock<
      Promise<(SubscriptionInvoiceRawRow & { gym_name?: string | null }) | null>,
      [string, string]
    >;
  };
  readonly redisCache: {
    buildKey: jest.Mock<string, [string, string, string]>;
    get: jest.Mock<Promise<{ status: 'HIT' | 'MISS'; value: unknown }>, [string]>;
    set: jest.Mock<Promise<void>, [string, unknown, number]>;
  };
  readonly cacheStore: Map<string, unknown>;
}

export function createSubInvoicesHarness(gymId: string, requestId: string): SubInvoicesHarness {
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
    findInvoices: jest.fn<
      Promise<{ rows: SubscriptionInvoiceRawRow[]; total: number }>,
      [{ readonly gymId: string; readonly status: SubscriptionInvoiceStatus | null; readonly page: number; readonly limit: number }]
    >(async () => ({ rows: [], total: 0 })),
    findInvoiceById: jest.fn<
      Promise<(SubscriptionInvoiceRawRow & { gym_name?: string | null }) | null>,
      [string, string]
    >(async () => null),
  };

  const service = new AdminBillingSubscriptionInvoicesQueryService(
    tenantContext,
    readRepo as unknown as AdminBillingSubscriptionInvoicesReadRepository,
    redisCache as unknown as RedisCacheService,
  );

  return {
    controller: new AdminBillingSubscriptionInvoicesQueryController(service),
    service,
    readRepo,
    redisCache,
    cacheStore,
  };
}
