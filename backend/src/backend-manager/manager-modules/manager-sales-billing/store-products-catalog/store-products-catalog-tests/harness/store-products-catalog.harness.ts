// RESPONSIBILITY: Isolated NestJS test harness wiring store-products-catalog with mocked core infrastructure (Gate 8, Rule 112).
// FLOW: Unit specs -> createStoreProductsCatalogHarness() -> exercises services & orchestrator cleanly offline.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { ManagerStoreProductsCatalogReadRepository } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-repositories/manager-store-products-catalog-read.repository';
import { ManagerStoreProductsCatalogWriteRepository } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-repositories/manager-store-products-catalog-write.repository';
import { ManagerStoreProductsCatalogOrchestratorService } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-services/manager-store-products-catalog-orchestrator.service';
import { ManagerStoreProductsCatalogQueryService } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-services/manager-store-products-catalog-query.service';
import {
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
  HARNESS_REQUEST_ID,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-tests/harness/store-products-catalog.seed';

export interface StoreProductsCatalogHarness {
  queryService: ManagerStoreProductsCatalogQueryService;
  orchestrator: ManagerStoreProductsCatalogOrchestratorService;
  readRepo: {
    findPaginated: jest.Mock;
    findById: jest.Mock;
    fetchCatalogSummary: jest.Mock;
    fetchSettledOrderMetrics: jest.Mock;
  };
  writeRepo: {
    lockActiveById: jest.Mock;
    insertProduct: jest.Mock;
    updateProductById: jest.Mock;
    softDeleteById: jest.Mock;
    recordEventAndAudit: jest.Mock;
  };
  redisCache: {
    buildKey: jest.Mock;
    set: jest.Mock;
  };
}

/** Creates an isolated TestingModule running afterCommit hooks synchronously. */
export async function createStoreProductsCatalogHarness(): Promise<StoreProductsCatalogHarness> {
  const readRepo = {
    findPaginated: jest.fn(),
    findById: jest.fn(),
    fetchCatalogSummary: jest.fn(),
    fetchSettledOrderMetrics: jest.fn(),
  };
  const writeRepo = {
    lockActiveById: jest.fn(),
    insertProduct: jest.fn(),
    updateProductById: jest.fn(),
    softDeleteById: jest.fn(),
    recordEventAndAudit: jest.fn(),
  };
  const redisCache = {
    buildKey: jest.fn((...parts: string[]) => parts.join(':')),
    set: jest.fn().mockResolvedValue(undefined),
  };

  const moduleRef = await Test.createTestingModule({
    providers: [
      ManagerStoreProductsCatalogQueryService,
      ManagerStoreProductsCatalogOrchestratorService,
      { provide: ManagerStoreProductsCatalogReadRepository, useValue: readRepo },
      { provide: ManagerStoreProductsCatalogWriteRepository, useValue: writeRepo },
      {
        provide: TenantContextService,
        useValue: {
          getGymId: () => HARNESS_GYM_ID,
          getBranchId: () => HARNESS_BRANCH_ID,
          getRequestId: () => HARNESS_REQUEST_ID,
        },
      },
      {
        provide: TenantDataSourceManagerService,
        useValue: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) },
      },
      {
        provide: UnitOfWorkService,
        useValue: {
          execute: jest.fn(async (_ds: unknown, work: (s: unknown) => Promise<unknown>) => {
            const hooks: Array<() => Promise<void> | void> = [];
            const res = await work({
              manager: {},
              onAfterCommit: (fn: () => Promise<void> | void) => hooks.push(fn),
            });
            for (const fn of hooks) await fn();
            return res;
          }),
        },
      },
      {
        provide: IdempotencyService,
        useValue: {
          executeOnce: jest.fn(
            async (_opts: unknown, work: () => Promise<{ statusCode: number; body: unknown }>) => {
              const out = await work();
              return { ...out, replayed: false };
            },
          ),
        },
      },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    queryService: moduleRef.get(ManagerStoreProductsCatalogQueryService),
    orchestrator: moduleRef.get(ManagerStoreProductsCatalogOrchestratorService),
    readRepo,
    writeRepo,
    redisCache,
  };
}
