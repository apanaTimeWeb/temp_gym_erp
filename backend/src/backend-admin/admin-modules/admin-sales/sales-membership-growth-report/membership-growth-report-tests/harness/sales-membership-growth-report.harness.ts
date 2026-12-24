// RESPONSIBILITY: 3-slot standalone DI harness for sales-membership-growth-report unit tests (Rule 113).
// FLOW: Spec -> buildMemGrowthHarness() -> isolated QueryController & QueryService.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminSalesMembershipGrowthReportQueryController } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-controllers/admin-sales-membership-growth-report-query.controller';
import { AdminSalesMembershipGrowthReportReadRepository } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-repositories/admin-sales-membership-growth-report-read.repository';
import { AdminSalesMembershipGrowthReportQueryService } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-services/admin-sales-membership-growth-report-query.service';

import type { TestingModule } from '@nestjs/testing';

export interface MemGrowthHarness {
  readonly moduleRef: TestingModule;
  readonly controller: AdminSalesMembershipGrowthReportQueryController;
  readonly service: AdminSalesMembershipGrowthReportQueryService;
  readonly readRepo: jest.Mocked<AdminSalesMembershipGrowthReportReadRepository>;
  readonly redisCache: jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;
}

export async function buildMemGrowthHarness(): Promise<MemGrowthHarness> {
  const readRepo = {
    getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
    existsBranch: jest.fn().mockResolvedValue(true),
    listBranchReferences: jest.fn().mockResolvedValue([]),
    fetchGrowthByBranch: jest.fn().mockResolvedValue([]),
  } as unknown as jest.Mocked<AdminSalesMembershipGrowthReportReadRepository>;

  const redisCache = {
    buildKey: jest.fn((ns: string, scope: string, key: string) => `${ns}:${scope}:${key}`),
    get: jest.fn().mockResolvedValue({ status: 'MISS', value: null }),
    set: jest.fn().mockResolvedValue(undefined),
  } as jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;

  const moduleRef = await Test.createTestingModule({
    controllers: [AdminSalesMembershipGrowthReportQueryController],
    providers: [
      AdminSalesMembershipGrowthReportQueryService,
      { provide: AdminSalesMembershipGrowthReportReadRepository, useValue: readRepo },
      {
        provide: TenantContextService,
        useValue: {
          getGymId: () => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          getRequestId: () => 'req-mg-1',
        },
      },
      { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn() } },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    moduleRef,
    controller: moduleRef.get(AdminSalesMembershipGrowthReportQueryController),
    service: moduleRef.get(AdminSalesMembershipGrowthReportQueryService),
    readRepo,
    redisCache,
  };
}
