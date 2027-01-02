// RESPONSIBILITY: Standalone NestJS testing harness bootstrapping membership-lifecycle offline (Gate 8).
// FLOW: Jest test -> createMembershipLifecycleHarness() -> isolated TestingModule with mocked host contracts.

import { Test, type TestingModule } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { ManagerMembershipPlansRepository } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-repositories/manager-membership-lifecycle-plans.repository';
import { ManagerMembershipSubscriptionsRepository } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-repositories/manager-membership-lifecycle-subscriptions.repository';
import { ManagerMembershipLifecycleOrchestratorService } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-services/manager-membership-lifecycle-orchestrator.service';
import { ManagerMembershipLifecyclePlansService } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-services/manager-membership-lifecycle-plans.service';
import { ManagerMembershipLifecycleQueryService } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-services/manager-membership-lifecycle-query.service';
import { ManagerMembershipLifecycleTransitionsService } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-services/manager-membership-lifecycle-transitions.service';
import {
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-tests/harness/membership-lifecycle.seed';

export interface MembershipLifecycleHarness {
  readonly moduleRef: TestingModule;
  readonly queryService: ManagerMembershipLifecycleQueryService;
  readonly plansService: ManagerMembershipLifecyclePlansService;
  readonly orchestrator: ManagerMembershipLifecycleOrchestratorService;
  readonly transitions: ManagerMembershipLifecycleTransitionsService;
  readonly plansRepo: jest.Mocked<ManagerMembershipPlansRepository>;
  readonly subsRepo: jest.Mocked<ManagerMembershipSubscriptionsRepository>;
}

/** Creates an isolated NestJS testing module wired with deterministic host contract mocks. */
export async function createMembershipLifecycleHarness(): Promise<MembershipLifecycleHarness> {
  const plansRepo = {
    findPaginatedPlans: jest.fn(),
    findPlanById: jest.fn(),
    insertPlan: jest.fn(),
    updatePlanById: jest.fn(),
    softDeletePlanById: jest.fn(),
  } as unknown as jest.Mocked<ManagerMembershipPlansRepository>;

  const subsRepo = {
    fetchOverviewRows: jest.fn(),
    getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
    countActiveSubscriptionsForPlan: jest.fn(),
    lockMemberById: jest.fn(),
    lockLatestSubscriptionForMember: jest.fn(),
    supersedeSubscriptionOnRenew: jest.fn().mockResolvedValue(undefined),
    insertSubscription: jest.fn(),
    freezeSubscriptionById: jest.fn(),
    unfreezeSubscriptionById: jest.fn(),
    cancelSubscriptionById: jest.fn(),
    fetchTargetBranches: jest.fn().mockResolvedValue([]),
    existsActiveTargetBranch: jest.fn(),
    transferMemberBranch: jest.fn(),
    updateMemberStatus: jest.fn(),
    insertChangeRequest: jest.fn(),
    recordEventAndAudit: jest.fn(),
  } as unknown as jest.Mocked<ManagerMembershipSubscriptionsRepository>;

  const moduleRef = await Test.createTestingModule({
    providers: [
      ManagerMembershipLifecycleQueryService,
      ManagerMembershipLifecyclePlansService,
      ManagerMembershipLifecycleOrchestratorService,
      ManagerMembershipLifecycleTransitionsService,
      { provide: ManagerMembershipPlansRepository, useValue: plansRepo },
      { provide: ManagerMembershipSubscriptionsRepository, useValue: subsRepo },
      {
        provide: TenantContextService,
        useValue: {
          getGymId: () => HARNESS_GYM_ID,
          getBranchId: () => HARNESS_BRANCH_ID,
          getRequestId: () => '99999999-9999-4999-8999-999999999999',
        },
      },
      { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) } },
      {
        provide: UnitOfWorkService,
        useValue: {
          execute: jest.fn(async (_ds: unknown, work: (s: { manager: unknown; onAfterCommit: (fn: () => void) => void }) => Promise<unknown>) => {
            const hooks: Array<() => void> = [];
            const res = await work({ manager: {}, onAfterCommit: (fn) => hooks.push(fn) });
            for (const h of hooks) h();
            return res;
          }),
        },
      },
      {
        provide: IdempotencyService,
        useValue: {
          executeOnce: jest.fn(async (_in: unknown, action: () => Promise<{ statusCode: number; body: Record<string, unknown> }>) => {
            const r = await action();
            return { replayed: false, ...r };
          }),
        },
      },
      {
        provide: RedisCacheService,
        useValue: {
          buildKey: (ns: string, scope: string, id: string) => `${ns}:${scope}:${id}`,
          get: jest.fn().mockResolvedValue({ status: 'MISS', value: null }),
          set: jest.fn().mockResolvedValue(undefined),
          delMany: jest.fn().mockResolvedValue(undefined),
        },
      },
    ],
  }).compile();

  return {
    moduleRef,
    queryService: moduleRef.get(ManagerMembershipLifecycleQueryService),
    plansService: moduleRef.get(ManagerMembershipLifecyclePlansService),
    orchestrator: moduleRef.get(ManagerMembershipLifecycleOrchestratorService),
    transitions: moduleRef.get(ManagerMembershipLifecycleTransitionsService),
    plansRepo,
    subsRepo,
  };
}
