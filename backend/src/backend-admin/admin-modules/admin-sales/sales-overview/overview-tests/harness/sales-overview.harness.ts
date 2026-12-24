// RESPONSIBILITY: Standalone DI testing harness stubbing core slots + split repos for sales-overview.
// FLOW: Unit specs -> createSalesOverviewHarness() -> isolated NestJS TestingModule.

import { Test } from '@nestjs/testing';

import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminSalesOverviewQueryController } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-controllers/admin-sales-overview-query.controller';
import { AdminSalesOverviewReadRepository } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-repositories/admin-sales-overview-read.repository';
import { AdminSalesOverviewReferralRepository } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-repositories/admin-sales-overview-referral.repository';
import { AdminSalesOverviewQueryService } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-services/admin-sales-overview-query.service';
import { FIXTURE_GYM_ID } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-tests/fixtures/admin-sales-overview-mock-scenarios';

export interface SalesOverviewHarness {
  readonly queryController: AdminSalesOverviewQueryController;
  readonly readRepo: {
    existsActiveBranch: jest.Mock;
    getTenantTimezone: jest.Mock;
    queryCurrencyTotals: jest.Mock;
    queryPaymentBuckets: jest.Mock;
    queryMemberBuckets: jest.Mock;
  };
  readonly referralRepo: {
    queryReferralRevenueRows: jest.Mock;
    listActiveReferralSources: jest.Mock;
  };
  readonly redisCache: { buildKey: jest.Mock; get: jest.Mock; set: jest.Mock };
}

export async function createSalesOverviewHarness(gymId: string = FIXTURE_GYM_ID): Promise<SalesOverviewHarness> {
  const readRepo = {
    existsActiveBranch: jest.fn().mockResolvedValue(true),
    getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
    queryCurrencyTotals: jest.fn().mockResolvedValue([]),
    queryPaymentBuckets: jest.fn().mockResolvedValue([]),
    queryMemberBuckets: jest.fn().mockResolvedValue([]),
  };
  const referralRepo = {
    queryReferralRevenueRows: jest.fn().mockResolvedValue([]),
    listActiveReferralSources: jest.fn().mockResolvedValue([]),
  };
  const redisCache = {
    buildKey: jest.fn((ns: string, tenant: string, suffix: string) => `cache:${ns}:${tenant}:${suffix}`),
    get: jest.fn().mockResolvedValue({ status: CACHE_HEADER_VALUES.MISS, value: null }),
    set: jest.fn().mockResolvedValue(undefined),
  };

  const moduleRef = await Test.createTestingModule({
    controllers: [AdminSalesOverviewQueryController],
    providers: [
      AdminSalesOverviewQueryService,
      { provide: AdminSalesOverviewReadRepository, useValue: readRepo },
      { provide: AdminSalesOverviewReferralRepository, useValue: referralRepo },
      { provide: TenantContextService, useValue: { getGymId: (): string => gymId, getRequestId: (): string => 'req-test-sales' } },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    queryController: moduleRef.get(AdminSalesOverviewQueryController),
    readRepo,
    referralRepo,
    redisCache,
  };
}
