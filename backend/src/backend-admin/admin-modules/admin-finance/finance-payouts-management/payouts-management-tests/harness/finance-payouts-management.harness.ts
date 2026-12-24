// RESPONSIBILITY: Standalone DI testing harness stubbing the 3 host core slots + split repos for finance-payouts-management.
// FLOW: Unit specs -> createFinancePayoutsHarness() -> isolated NestJS TestingModule (zero DB/Redis needed).

import { Test } from '@nestjs/testing';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminFinancePayoutsManagementQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-controllers/admin-finance-payouts-management-query.controller';
import { AdminFinancePayoutsManagementPnlReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-repositories/admin-finance-payouts-management-pnl-read.repository';
import { AdminFinancePayoutsManagementReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-repositories/admin-finance-payouts-management-read.repository';
import { AdminFinancePayoutsManagementQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-services/admin-finance-payouts-management-query.service';
import { FIXTURE_GYM_ID } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-tests/fixtures/admin-finance-payouts-management-mock-scenarios';

export interface FinancePayoutsHarness {
  readonly controller: AdminFinancePayoutsManagementQueryController;
  readonly service: AdminFinancePayoutsManagementQueryService;
  readonly readRepo: {
    existsActiveBranch: jest.Mock;
    findById: jest.Mock;
    findPaginated: jest.Mock;
    aggregateKpis: jest.Mock;
  };
  readonly pnlRepo: {
    fetchBranchMonthlyPnl: jest.Mock;
  };
  readonly redisCache: {
    buildKey: jest.Mock;
    get: jest.Mock;
    set: jest.Mock;
    delMany: jest.Mock;
  };
}

/** Builds an isolated NestJS TestingModule for finance-payouts-management with typed host mocks. */
export async function createFinancePayoutsHarness(
  gymId: string = FIXTURE_GYM_ID,
): Promise<FinancePayoutsHarness> {
  const readRepo = {
    existsActiveBranch: jest.fn().mockResolvedValue(true),
    findById: jest.fn().mockResolvedValue(null),
    findPaginated: jest.fn().mockResolvedValue({ rows: [], total: 0 }),
    aggregateKpis: jest.fn().mockResolvedValue([]),
  };
  const pnlRepo = {
    fetchBranchMonthlyPnl: jest.fn().mockResolvedValue([]),
  };
  const redisCache = {
    buildKey: jest.fn((ns: string, tenant: string, id: string) => `cache:${ns}:${tenant}:${id}`),
    get: jest.fn().mockResolvedValue({ status: CACHE_HEADER_VALUES.MISS, value: null }),
    set: jest.fn().mockResolvedValue(undefined),
    delMany: jest.fn().mockResolvedValue(undefined),
  };

  const moduleRef = await Test.createTestingModule({
    controllers: [AdminFinancePayoutsManagementQueryController],
    providers: [
      AdminFinancePayoutsManagementQueryService,
      { provide: AdminFinancePayoutsManagementReadRepository, useValue: readRepo },
      { provide: AdminFinancePayoutsManagementPnlReadRepository, useValue: pnlRepo },
      {
        provide: TenantContextService,
        useValue: { getGymId: (): string => gymId, getRequestId: (): string => 'req-test-payouts' },
      },
      {
        provide: TenantDataSourceManagerService,
        useValue: { getCurrentTenantDataSource: jest.fn() },
      },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    controller: moduleRef.get(AdminFinancePayoutsManagementQueryController),
    service: moduleRef.get(AdminFinancePayoutsManagementQueryService),
    readRepo,
    pnlRepo,
    redisCache,
  };
}
