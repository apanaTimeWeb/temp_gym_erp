// RESPONSIBILITY: 3-slot standalone DI harness for hr-performance-analytics unit tests (Rule 113).
// FLOW: Spec -> buildHrPerfHarness() -> isolated QueryController & QueryService.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminHrPerformanceAnalyticsQueryController } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-controllers/admin-hr-performance-analytics-query.controller';
import { AdminHrPerformanceAnalyticsReadRepository } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-repositories/admin-hr-performance-analytics-read.repository';
import { AdminHrPerformanceAnalyticsQueryService } from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-services/admin-hr-performance-analytics-query.service';

import type { TestingModule } from '@nestjs/testing';

export interface HrPerfHarness {
  readonly moduleRef: TestingModule;
  readonly controller: AdminHrPerformanceAnalyticsQueryController;
  readonly service: AdminHrPerformanceAnalyticsQueryService;
  readonly readRepo: jest.Mocked<AdminHrPerformanceAnalyticsReadRepository>;
  readonly redisCache: jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;
}

export async function buildHrPerfHarness(): Promise<HrPerfHarness> {
  const readRepo = {
    getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
    existsBranch: jest.fn().mockResolvedValue(true),
    fetchStaffPerformance: jest.fn(),
  } as unknown as jest.Mocked<AdminHrPerformanceAnalyticsReadRepository>;

  const redisCache = {
    buildKey: jest.fn((ns: string, scope: string, key: string) => `${ns}:${scope}:${key}`),
    get: jest.fn().mockResolvedValue({ status: 'MISS', value: null }),
    set: jest.fn().mockResolvedValue(undefined),
  } as jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;

  const moduleRef = await Test.createTestingModule({
    controllers: [AdminHrPerformanceAnalyticsQueryController],
    providers: [
      AdminHrPerformanceAnalyticsQueryService,
      { provide: AdminHrPerformanceAnalyticsReadRepository, useValue: readRepo },
      { provide: TenantContextService, useValue: { getGymId: () => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', getRequestId: () => 'req-hrp-1' } },
      { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn() } },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    moduleRef,
    controller: moduleRef.get(AdminHrPerformanceAnalyticsQueryController),
    service: moduleRef.get(AdminHrPerformanceAnalyticsQueryService),
    readRepo,
    redisCache,
  };
}
