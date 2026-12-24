// RESPONSIBILITY: 3-slot standalone DI harness for sales-membership-report unit tests (Rule 113).
// FLOW: Spec -> buildSalesMemReportHarness() -> isolated QueryController & QueryService.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminSalesMembershipReportQueryController } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-controllers/admin-sales-membership-report-query.controller';
import { AdminSalesMembershipReportReadRepository } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-repositories/admin-sales-membership-report-read.repository';
import { AdminSalesMembershipReportQueryService } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-services/admin-sales-membership-report-query.service';

import type { TestingModule } from '@nestjs/testing';

export interface SalesMemReportHarness {
  readonly moduleRef: TestingModule;
  readonly controller: AdminSalesMembershipReportQueryController;
  readonly service: AdminSalesMembershipReportQueryService;
  readonly readRepo: jest.Mocked<AdminSalesMembershipReportReadRepository>;
  readonly redisCache: jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;
}

export async function buildSalesMemReportHarness(): Promise<SalesMemReportHarness> {
  const readRepo = {
    getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
    existsBranch: jest.fn().mockResolvedValue(true),
    fetchPlanRows: jest.fn().mockResolvedValue([]),
    fetchRefundTotals: jest.fn().mockResolvedValue({ refundsMinor: '0', currencyCode: null }),
  } as unknown as jest.Mocked<AdminSalesMembershipReportReadRepository>;

  const redisCache = {
    buildKey: jest.fn((ns: string, scope: string, key: string) => `${ns}:${scope}:${key}`),
    get: jest.fn().mockResolvedValue({ status: 'MISS', value: null }),
    set: jest.fn().mockResolvedValue(undefined),
  } as jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;

  const moduleRef = await Test.createTestingModule({
    controllers: [AdminSalesMembershipReportQueryController],
    providers: [
      AdminSalesMembershipReportQueryService,
      { provide: AdminSalesMembershipReportReadRepository, useValue: readRepo },
      {
        provide: TenantContextService,
        useValue: {
          getGymId: () => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          getRequestId: () => 'req-smr-1',
        },
      },
      { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn() } },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    moduleRef,
    controller: moduleRef.get(AdminSalesMembershipReportQueryController),
    service: moduleRef.get(AdminSalesMembershipReportQueryService),
    readRepo,
    redisCache,
  };
}
