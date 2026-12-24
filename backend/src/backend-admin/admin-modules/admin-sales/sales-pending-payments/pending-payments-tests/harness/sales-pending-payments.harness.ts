// RESPONSIBILITY: 3-slot standalone DI harness for sales-pending-payments unit tests (Rule 113).
// FLOW: Spec -> buildSalesPendingHarness() -> isolated QueryController & QueryService.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminSalesPendingPaymentsQueryController } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-controllers/admin-sales-pending-payments-query.controller';
import { AdminSalesPendingPaymentsReadRepository } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-repositories/admin-sales-pending-payments-read.repository';
import { AdminSalesPendingPaymentsQueryService } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-services/admin-sales-pending-payments-query.service';

import type { TestingModule } from '@nestjs/testing';

export interface SalesPendingHarness {
  readonly moduleRef: TestingModule;
  readonly controller: AdminSalesPendingPaymentsQueryController;
  readonly service: AdminSalesPendingPaymentsQueryService;
  readonly readRepo: jest.Mocked<AdminSalesPendingPaymentsReadRepository>;
  readonly redisCache: jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;
}

export async function buildSalesPendingHarness(): Promise<SalesPendingHarness> {
  const readRepo = {
    getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
    existsBranch: jest.fn().mockResolvedValue(true),
    fetchPendingPage: jest.fn().mockResolvedValue({ rows: [], total: 0 }),
  } as unknown as jest.Mocked<AdminSalesPendingPaymentsReadRepository>;

  const redisCache = {
    buildKey: jest.fn((ns: string, scope: string, key: string) => `${ns}:${scope}:${key}`),
    get: jest.fn().mockResolvedValue({ status: 'MISS', value: null }),
    set: jest.fn().mockResolvedValue(undefined),
  } as jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;

  const moduleRef = await Test.createTestingModule({
    controllers: [AdminSalesPendingPaymentsQueryController],
    providers: [
      AdminSalesPendingPaymentsQueryService,
      { provide: AdminSalesPendingPaymentsReadRepository, useValue: readRepo },
      {
        provide: TenantContextService,
        useValue: {
          getGymId: () => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          getRequestId: () => 'req-sp-1',
        },
      },
      { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn() } },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    moduleRef,
    controller: moduleRef.get(AdminSalesPendingPaymentsQueryController),
    service: moduleRef.get(AdminSalesPendingPaymentsQueryService),
    readRepo,
    redisCache,
  };
}
