// RESPONSIBILITY: 3-slot standalone DI harness for sales-memberships unit tests (Rule 113).
// FLOW: Spec -> buildSalesMembershipsHarness() -> isolated QueryController & QueryService.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminSalesMembershipsQueryController } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-controllers/admin-sales-memberships-query.controller';
import { AdminSalesMembershipsReadRepository } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-repositories/admin-sales-memberships-read.repository';
import { AdminSalesMembershipsQueryService } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-services/admin-sales-memberships-query.service';

import type { TestingModule } from '@nestjs/testing';

export interface SalesMembershipsHarness {
  readonly moduleRef: TestingModule;
  readonly controller: AdminSalesMembershipsQueryController;
  readonly service: AdminSalesMembershipsQueryService;
  readonly readRepo: jest.Mocked<AdminSalesMembershipsReadRepository>;
  readonly redisCache: jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;
}

export async function buildSalesMembershipsHarness(): Promise<SalesMembershipsHarness> {
  const readRepo = {
    getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
    existsBranch: jest.fn().mockResolvedValue(true),
    fetchMembershipsPage: jest.fn().mockResolvedValue({ rows: [], total: 0 }),
  } as unknown as jest.Mocked<AdminSalesMembershipsReadRepository>;

  const redisCache = {
    buildKey: jest.fn((ns: string, scope: string, key: string) => `${ns}:${scope}:${key}`),
    get: jest.fn().mockResolvedValue({ status: 'MISS', value: null }),
    set: jest.fn().mockResolvedValue(undefined),
  } as jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;

  const moduleRef = await Test.createTestingModule({
    controllers: [AdminSalesMembershipsQueryController],
    providers: [
      AdminSalesMembershipsQueryService,
      { provide: AdminSalesMembershipsReadRepository, useValue: readRepo },
      {
        provide: TenantContextService,
        useValue: {
          getGymId: () => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          getRequestId: () => 'req-sm-1',
        },
      },
      { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn() } },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    moduleRef,
    controller: moduleRef.get(AdminSalesMembershipsQueryController),
    service: moduleRef.get(AdminSalesMembershipsQueryService),
    readRepo,
    redisCache,
  };
}
