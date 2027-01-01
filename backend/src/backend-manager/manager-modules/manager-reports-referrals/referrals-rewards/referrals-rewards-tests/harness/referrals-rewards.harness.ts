// RESPONSIBILITY: Isolated NestJS test harness wiring referrals-rewards with mocked core infrastructure (Gate 8, Rule 112).
// FLOW: Unit specs -> createReferralsRewardsHarness() -> exercises services & orchestrator cleanly offline.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { ManagerReferralsRewardsReadRepository } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-repositories/manager-referrals-rewards-read.repository';
import { ManagerReferralsRewardsWriteRepository } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-repositories/manager-referrals-rewards-write.repository';
import { ManagerReferralsRewardsOrchestratorService } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-services/manager-referrals-rewards-orchestrator.service';
import { ManagerReferralsRewardsQueryService } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-services/manager-referrals-rewards-query.service';
import {
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
  HARNESS_REQUEST_ID,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-tests/harness/referrals-rewards.seed';

export interface ReferralsRewardsHarness {
  queryService: ManagerReferralsRewardsQueryService;
  orchestrator: ManagerReferralsRewardsOrchestratorService;
  readRepo: {
    fetchKpis: jest.Mock;
    findPaginated: jest.Mock;
    findById: jest.Mock;
    findReferrerMember: jest.Mock;
    isMemberBlacklistedInBranch: jest.Mock;
    isPhoneBlacklistedInBranch: jest.Mock;
    doesReferralSourceExist: jest.Mock;
  };
  writeRepo: {
    lockActiveById: jest.Mock;
    insertReferral: jest.Mock;
    claimRewardConditionally: jest.Mock;
    recordEventAndAudit: jest.Mock;
  };
  redisCache: {
    buildKey: jest.Mock;
    set: jest.Mock;
  };
}

/** Creates an isolated TestingModule running afterCommit hooks synchronously. */
export async function createReferralsRewardsHarness(): Promise<ReferralsRewardsHarness> {
  const readRepo = {
    fetchKpis: jest.fn(),
    findPaginated: jest.fn(),
    findById: jest.fn(),
    findReferrerMember: jest.fn(),
    isMemberBlacklistedInBranch: jest.fn().mockResolvedValue(false),
    isPhoneBlacklistedInBranch: jest.fn().mockResolvedValue(false),
    doesReferralSourceExist: jest.fn(),
  };
  const writeRepo = {
    lockActiveById: jest.fn(),
    insertReferral: jest.fn(),
    claimRewardConditionally: jest.fn(),
    recordEventAndAudit: jest.fn(),
  };
  const redisCache = {
    buildKey: jest.fn((...parts: string[]) => parts.join(':')),
    set: jest.fn().mockResolvedValue(undefined),
  };

  const moduleRef = await Test.createTestingModule({
    providers: [
      ManagerReferralsRewardsQueryService,
      ManagerReferralsRewardsOrchestratorService,
      { provide: ManagerReferralsRewardsReadRepository, useValue: readRepo },
      { provide: ManagerReferralsRewardsWriteRepository, useValue: writeRepo },
      {
        provide: TenantContextService,
        useValue: {
          getGymId: () => HARNESS_GYM_ID,
          getBranchId: () => HARNESS_BRANCH_ID,
          getRequestId: () => HARNESS_REQUEST_ID,
        },
      },
      {
        provide: TenantDataSourceManagerService,
        useValue: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) },
      },
      {
        provide: UnitOfWorkService,
        useValue: {
          execute: jest.fn(async (_ds: unknown, work: (s: unknown) => Promise<unknown>) => {
            const hooks: Array<() => Promise<void> | void> = [];
            const res = await work({
              manager: {},
              onAfterCommit: (fn: () => Promise<void> | void) => hooks.push(fn),
            });
            for (const fn of hooks) await fn();
            return res;
          }),
        },
      },
      {
        provide: IdempotencyService,
        useValue: {
          executeOnce: jest.fn(
            async (_opts: unknown, work: () => Promise<{ statusCode: number; body: unknown }>) => {
              const out = await work();
              return { ...out, replayed: false };
            },
          ),
        },
      },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    queryService: moduleRef.get(ManagerReferralsRewardsQueryService),
    orchestrator: moduleRef.get(ManagerReferralsRewardsOrchestratorService),
    readRepo,
    writeRepo,
    redisCache,
  };
}
