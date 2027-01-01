// RESPONSIBILITY: Standalone DI testing harness stubbing the 3 host core slots + read repo for finance-payments.
// FLOW: Unit specs -> createFinancePaymentsHarness() -> isolated NestJS TestingModule (zero DB/Redis needed).

import { Test } from '@nestjs/testing';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminFinancePaymentsQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-controllers/admin-finance-payments-query.controller';
import { AdminFinancePaymentsReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/admin-finance-payments-read.repository';
import { AdminFinancePaymentsQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-services/admin-finance-payments-query.service';
import { FIXTURE_GYM_ID } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-tests/fixtures/admin-finance-payments-mock-scenarios';

export interface FinancePaymentsHarness {
  readonly controller: AdminFinancePaymentsQueryController;
  readonly service: AdminFinancePaymentsQueryService;
  readonly readRepo: {
    existsActiveBranch: jest.Mock;
    existsActiveMember: jest.Mock;
    findPaginated: jest.Mock;
  };
  readonly redisCache: {
    buildKey: jest.Mock;
    get: jest.Mock;
    set: jest.Mock;
    delMany: jest.Mock;
  };
}

/** Builds an isolated NestJS TestingModule for finance-payments with typed host mocks. */
export async function createFinancePaymentsHarness(
  gymId: string = FIXTURE_GYM_ID,
): Promise<FinancePaymentsHarness> {
  const readRepo = {
    existsActiveBranch: jest.fn().mockResolvedValue(true),
    existsActiveMember: jest.fn().mockResolvedValue(true),
    findPaginated: jest.fn().mockResolvedValue({ rows: [], total: 0 }),
  };
  const redisCache = {
    buildKey: jest.fn((ns: string, tenant: string, id: string) => `cache:${ns}:${tenant}:${id}`),
    get: jest.fn().mockResolvedValue({ status: CACHE_HEADER_VALUES.MISS, value: null }),
    set: jest.fn().mockResolvedValue(undefined),
    delMany: jest.fn().mockResolvedValue(undefined),
  };

  const moduleRef = await Test.createTestingModule({
    controllers: [AdminFinancePaymentsQueryController],
    providers: [
      AdminFinancePaymentsQueryService,
      { provide: AdminFinancePaymentsReadRepository, useValue: readRepo },
      {
        provide: TenantContextService,
        useValue: { getGymId: (): string => gymId, getRequestId: (): string => 'req-test-payments' },
      },
      {
        provide: TenantDataSourceManagerService,
        useValue: { getCurrentTenantDataSource: jest.fn() },
      },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    controller: moduleRef.get(AdminFinancePaymentsQueryController),
    service: moduleRef.get(AdminFinancePaymentsQueryService),
    readRepo,
    redisCache,
  };
}
