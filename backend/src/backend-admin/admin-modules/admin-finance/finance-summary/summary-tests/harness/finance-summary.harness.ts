// RESPONSIBILITY: 3-slot standalone DI harness for finance-summary unit tests (Rule 113).
// FLOW: Spec -> buildFinanceSummaryHarness() -> isolated QueryController & QueryService.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminFinanceSummaryQueryController } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-controllers/admin-finance-summary-query.controller';
import { AdminFinanceSummaryBreakdownRepository } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-repositories/admin-finance-summary-breakdown.repository';
import { AdminFinanceSummaryReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-repositories/admin-finance-summary-read.repository';
import { AdminFinanceSummaryQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-services/admin-finance-summary-query.service';

import type { TestingModule } from '@nestjs/testing';

export interface FinanceSummaryHarness {
  readonly moduleRef: TestingModule;
  readonly controller: AdminFinanceSummaryQueryController;
  readonly service: AdminFinanceSummaryQueryService;
  readonly readRepo: jest.Mocked<AdminFinanceSummaryReadRepository>;
  readonly breakdownRepo: jest.Mocked<AdminFinanceSummaryBreakdownRepository>;
  readonly redisCache: jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;
}

export async function buildFinanceSummaryHarness(): Promise<FinanceSummaryHarness> {
  const readRepo = {
    getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
    existsBranch: jest.fn().mockResolvedValue(true),
    fetchHeadlineTotals: jest.fn(),
  } as unknown as jest.Mocked<AdminFinanceSummaryReadRepository>;

  const breakdownRepo = {
    fetchRevenueByMethod: jest.fn(),
    fetchTimeSeries: jest.fn(),
  } as unknown as jest.Mocked<AdminFinanceSummaryBreakdownRepository>;

  const redisCache = {
    buildKey: jest.fn((ns: string, scope: string, key: string) => `${ns}:${scope}:${key}`),
    get: jest.fn().mockResolvedValue({ status: 'MISS', value: null }),
    set: jest.fn().mockResolvedValue(undefined),
  } as jest.Mocked<Pick<RedisCacheService, 'buildKey' | 'get' | 'set'>>;

  const moduleRef = await Test.createTestingModule({
    controllers: [AdminFinanceSummaryQueryController],
    providers: [
      AdminFinanceSummaryQueryService,
      { provide: AdminFinanceSummaryReadRepository, useValue: readRepo },
      { provide: AdminFinanceSummaryBreakdownRepository, useValue: breakdownRepo },
      { provide: TenantContextService, useValue: { getGymId: () => '11111111-1111-4111-8111-111111111111', getRequestId: () => 'req-summary-1' } },
      { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn() } },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    moduleRef,
    controller: moduleRef.get(AdminFinanceSummaryQueryController),
    service: moduleRef.get(AdminFinanceSummaryQueryService),
    readRepo,
    breakdownRepo,
    redisCache,
  };
}
