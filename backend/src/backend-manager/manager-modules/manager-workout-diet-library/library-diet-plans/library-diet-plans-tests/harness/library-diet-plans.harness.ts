// RESPONSIBILITY: Isolated NestJS test harness wiring library-diet-plans with mocked core infra (Gate 8, Rule 112).
import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { ManagerLibraryDietPlansReadRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-repositories/manager-library-diet-plans-read.repository';
import { ManagerLibraryDietPlansWriteRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-repositories/manager-library-diet-plans-write.repository';
import { ManagerLibraryDietPlansOrchestratorService } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-services/manager-library-diet-plans-orchestrator.service';
import { ManagerLibraryDietPlansQueryService } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-services/manager-library-diet-plans-query.service';
import {
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
  HARNESS_REQUEST_ID,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-tests/harness/library-diet-plans.seed';

export interface LibraryDietPlansHarness {
  queryService: ManagerLibraryDietPlansQueryService;
  orchestrator: ManagerLibraryDietPlansOrchestratorService;
  readRepo: { findPaginated: jest.Mock; findById: jest.Mock; countActiveAssignments: jest.Mock };
  writeRepo: { lockActiveById: jest.Mock; insertDietPlan: jest.Mock; updateDietPlanById: jest.Mock; softDeleteById: jest.Mock; recordEventAndAudit: jest.Mock };
  redisCache: { buildKey: jest.Mock; set: jest.Mock };
}

export async function createLibraryDietPlansHarness(): Promise<LibraryDietPlansHarness> {
  const readRepo = { findPaginated: jest.fn(), findById: jest.fn(), countActiveAssignments: jest.fn().mockResolvedValue(0) };
  const writeRepo = { lockActiveById: jest.fn(), insertDietPlan: jest.fn(), updateDietPlanById: jest.fn(), softDeleteById: jest.fn(), recordEventAndAudit: jest.fn() };
  const redisCache = { buildKey: jest.fn((...parts: string[]) => parts.join(':')), set: jest.fn().mockResolvedValue(undefined) };

  const moduleRef = await Test.createTestingModule({
    providers: [
      ManagerLibraryDietPlansQueryService,
      ManagerLibraryDietPlansOrchestratorService,
      { provide: ManagerLibraryDietPlansReadRepository, useValue: readRepo },
      { provide: ManagerLibraryDietPlansWriteRepository, useValue: writeRepo },
      { provide: TenantContextService, useValue: { getGymId: () => HARNESS_GYM_ID, getBranchId: () => HARNESS_BRANCH_ID, getRequestId: () => HARNESS_REQUEST_ID } },
      { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) } },
      {
        provide: UnitOfWorkService,
        useValue: {
          execute: jest.fn(async (_ds: unknown, work: (s: unknown) => Promise<unknown>) => {
            const hooks: Array<() => Promise<void> | void> = [];
            const res = await work({ manager: {}, onAfterCommit: (fn: () => Promise<void> | void) => hooks.push(fn) });
            for (const fn of hooks) await fn();
            return res;
          }),
        },
      },
      { provide: IdempotencyService, useValue: { executeOnce: jest.fn(async (_o: unknown, work: () => Promise<{ statusCode: number; body: unknown }>) => ({ ...(await work()), replayed: false })) } },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    queryService: moduleRef.get(ManagerLibraryDietPlansQueryService),
    orchestrator: moduleRef.get(ManagerLibraryDietPlansOrchestratorService),
    readRepo, writeRepo, redisCache,
  };
}
