// RESPONSIBILITY: Standalone DI testing harness stubbing the 3 host core slots + read repo for finance-expenses.
// FLOW: Unit specs -> createFinanceExpensesHarness() -> isolated NestJS TestingModule (zero DB/Redis needed).

import { Test } from '@nestjs/testing';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminFinanceExpensesQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-controllers/admin-finance-expenses-query.controller';
import { AdminFinanceExpensesReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-repositories/admin-finance-expenses-read.repository';
import { AdminFinanceExpensesQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-services/admin-finance-expenses-query.service';
import { FIXTURE_GYM_ID } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-tests/fixtures/admin-finance-expenses-mock-scenarios';

export interface FinanceExpensesHarness {
  readonly controller: AdminFinanceExpensesQueryController;
  readonly service: AdminFinanceExpensesQueryService;
  readonly readRepo: {
    existsActiveBranch: jest.Mock;
    findPaginated: jest.Mock;
  };
  readonly redisCache: {
    buildKey: jest.Mock;
    get: jest.Mock;
    set: jest.Mock;
    delMany: jest.Mock;
  };
}

/** Builds an isolated NestJS TestingModule for finance-expenses with typed host mocks. */
export async function createFinanceExpensesHarness(
  gymId: string = FIXTURE_GYM_ID,
): Promise<FinanceExpensesHarness> {
  const readRepo = {
    existsActiveBranch: jest.fn().mockResolvedValue(true),
    findPaginated: jest.fn().mockResolvedValue({ rows: [], total: 0, currencyTotals: [] }),
  };
  const redisCache = {
    buildKey: jest.fn((ns: string, tenant: string, id: string) => `cache:${ns}:${tenant}:${id}`),
    get: jest.fn().mockResolvedValue({ status: CACHE_HEADER_VALUES.MISS, value: null }),
    set: jest.fn().mockResolvedValue(undefined),
    delMany: jest.fn().mockResolvedValue(undefined),
  };

  const moduleRef = await Test.createTestingModule({
    controllers: [AdminFinanceExpensesQueryController],
    providers: [
      AdminFinanceExpensesQueryService,
      { provide: AdminFinanceExpensesReadRepository, useValue: readRepo },
      {
        provide: TenantContextService,
        useValue: { getGymId: (): string => gymId, getRequestId: (): string => 'req-test-expenses' },
      },
      {
        provide: TenantDataSourceManagerService,
        useValue: { getCurrentTenantDataSource: jest.fn() },
      },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    controller: moduleRef.get(AdminFinanceExpensesQueryController),
    service: moduleRef.get(AdminFinanceExpensesQueryService),
    readRepo,
    redisCache,
  };
}
