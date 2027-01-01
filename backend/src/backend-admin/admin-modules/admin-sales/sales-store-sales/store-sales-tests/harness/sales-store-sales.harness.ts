// RESPONSIBILITY: 3-slot standalone DI harness for sales-store-sales unit tests (Rule 113).
// FLOW: Spec -> buildSalesStoreHarness() -> isolated QueryController & QueryService.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminSalesStoreSalesQueryController } from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-controllers/admin-sales-store-sales-query.controller';
import { AdminSalesStoreSalesReadRepository } from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-repositories/admin-sales-store-sales-read.repository';
import { AdminSalesStoreSalesQueryService } from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-services/admin-sales-store-sales-query.service';

import type { TestingModule } from '@nestjs/testing';

export interface SalesStoreHarness {
  readonly moduleRef: TestingModule;
  readonly controller: AdminSalesStoreSalesQueryController;
  readonly service: AdminSalesStoreSalesQueryService;
  readonly readRepo: jest.Mocked<AdminSalesStoreSalesReadRepository>;
  readonly redisCache: jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;
}

export async function buildSalesStoreHarness(): Promise<SalesStoreHarness> {
  const readRepo = {
    getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
    existsBranch: jest.fn().mockResolvedValue(true),
    fetchOrdersPage: jest.fn().mockResolvedValue({ rows: [], items: [], total: 0 }),
    fetchSummary: jest.fn().mockResolvedValue({ totalProducts: 0, totalOrders: 0, totalRevenueMinor: '0', currencyCode: null, lowStockProducts: [] }),
  } as unknown as jest.Mocked<AdminSalesStoreSalesReadRepository>;

  const redisCache = {
    buildKey: jest.fn((ns: string, scope: string, key: string) => `${ns}:${scope}:${key}`),
    get: jest.fn().mockResolvedValue({ status: 'MISS', value: null }),
    set: jest.fn().mockResolvedValue(undefined),
  } as jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;

  const moduleRef = await Test.createTestingModule({
    controllers: [AdminSalesStoreSalesQueryController],
    providers: [
      AdminSalesStoreSalesQueryService,
      { provide: AdminSalesStoreSalesReadRepository, useValue: readRepo },
      { provide: TenantContextService, useValue: { getGymId: () => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', getRequestId: () => 'req-st-1' } },
      { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn() } },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    moduleRef,
    controller: moduleRef.get(AdminSalesStoreSalesQueryController),
    service: moduleRef.get(AdminSalesStoreSalesQueryService),
    readRepo,
    redisCache,
  };
}
