// RESPONSIBILITY: 3-slot standalone DI harness for reports-cross-domain-overview unit tests (Rule 113).
// FLOW: Spec -> buildCrossDomainHarness() -> isolated QueryController & QueryService.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminReportsCrossDomainOverviewQueryController } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-controllers/admin-reports-cross-domain-overview-query.controller';
import { AdminReportsCrossDomainOverviewReadRepository } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-repositories/admin-reports-cross-domain-overview-read.repository';
import { AdminReportsCrossDomainOverviewQueryService } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-services/admin-reports-cross-domain-overview-query.service';

import type { TestingModule } from '@nestjs/testing';

export interface CrossDomainHarness {
  readonly moduleRef: TestingModule;
  readonly controller: AdminReportsCrossDomainOverviewQueryController;
  readonly service: AdminReportsCrossDomainOverviewQueryService;
  readonly readRepo: jest.Mocked<AdminReportsCrossDomainOverviewReadRepository>;
  readonly redisCache: jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;
}

export async function buildCrossDomainHarness(): Promise<CrossDomainHarness> {
  const readRepo = {
    getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
    existsBranch: jest.fn().mockResolvedValue(true),
    fetchExecutiveSnapshot: jest.fn(),
    fetchMonthlyTrends: jest.fn(),
    fetchBranchBenchmarks: jest.fn(),
  } as unknown as jest.Mocked<AdminReportsCrossDomainOverviewReadRepository>;

  const redisCache = {
    buildKey: jest.fn((ns: string, scope: string, key: string) => `${ns}:${scope}:${key}`),
    get: jest.fn().mockResolvedValue({ status: 'MISS', value: null }),
    set: jest.fn().mockResolvedValue(undefined),
  } as jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;

  const moduleRef = await Test.createTestingModule({
    controllers: [AdminReportsCrossDomainOverviewQueryController],
    providers: [
      AdminReportsCrossDomainOverviewQueryService,
      { provide: AdminReportsCrossDomainOverviewReadRepository, useValue: readRepo },
      { provide: TenantContextService, useValue: { getGymId: () => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', getRequestId: () => 'req-cd-1' } },
      { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn() } },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    moduleRef,
    controller: moduleRef.get(AdminReportsCrossDomainOverviewQueryController),
    service: moduleRef.get(AdminReportsCrossDomainOverviewQueryService),
    readRepo,
    redisCache,
  };
}
