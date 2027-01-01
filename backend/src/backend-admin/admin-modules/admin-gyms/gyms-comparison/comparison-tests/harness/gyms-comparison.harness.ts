// RESPONSIBILITY: 3-slot standalone DI harness for gyms-comparison unit tests (Rule 113).
// FLOW: Spec -> buildGymsComparisonHarness() -> isolated QueryController & QueryService.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminGymsComparisonQueryController } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-controllers/admin-gyms-comparison-query.controller';
import { AdminGymsComparisonReadRepository } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-repositories/admin-gyms-comparison-read.repository';
import { AdminGymsComparisonQueryService } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-services/admin-gyms-comparison-query.service';

import type { TestingModule } from '@nestjs/testing';

export interface GymsComparisonHarness {
  readonly moduleRef: TestingModule;
  readonly controller: AdminGymsComparisonQueryController;
  readonly service: AdminGymsComparisonQueryService;
  readonly readRepo: jest.Mocked<AdminGymsComparisonReadRepository>;
  readonly redisCache: jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;
}

export async function buildGymsComparisonHarness(): Promise<GymsComparisonHarness> {
  const readRepo = {
    getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
    fetchComparisonBranches: jest.fn(),
  } as unknown as jest.Mocked<AdminGymsComparisonReadRepository>;

  const redisCache = {
    buildKey: jest.fn((ns: string, scope: string, key: string) => `${ns}:${scope}:${key}`),
    get: jest.fn().mockResolvedValue({ status: 'MISS', value: null }),
    set: jest.fn().mockResolvedValue(undefined),
  } as jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;

  const moduleRef = await Test.createTestingModule({
    controllers: [AdminGymsComparisonQueryController],
    providers: [
      AdminGymsComparisonQueryService,
      { provide: AdminGymsComparisonReadRepository, useValue: readRepo },
      { provide: TenantContextService, useValue: { getGymId: () => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', getRequestId: () => 'req-comp-1' } },
      { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn() } },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    moduleRef,
    controller: moduleRef.get(AdminGymsComparisonQueryController),
    service: moduleRef.get(AdminGymsComparisonQueryService),
    readRepo,
    redisCache,
  };
}
