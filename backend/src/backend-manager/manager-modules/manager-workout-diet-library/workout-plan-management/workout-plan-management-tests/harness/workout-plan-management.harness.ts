// RESPONSIBILITY: Isolated NestJS test harness wiring workout-plan-management with mocked core infra (Gate 8, Rule 112).
import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { ManagerWorkoutPlanManagementReadRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-repositories/manager-workout-plan-management-read.repository';
import { ManagerWorkoutPlanManagementWriteRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-repositories/manager-workout-plan-management-write.repository';
import { ManagerWorkoutPlanManagementOrchestratorService } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-services/manager-workout-plan-management-orchestrator.service';
import { ManagerWorkoutPlanManagementQueryService } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-services/manager-workout-plan-management-query.service';
import {
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
  HARNESS_REQUEST_ID,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-tests/harness/workout-plan-management.seed';

export interface WorkoutPlanManagementHarness {
  queryService: ManagerWorkoutPlanManagementQueryService;
  orchestrator: ManagerWorkoutPlanManagementOrchestratorService;
  readRepo: { findPaginated: jest.Mock; findById: jest.Mock; countActiveAssignments: jest.Mock };
  writeRepo: { lockActiveById: jest.Mock; insertPlan: jest.Mock; updatePlanById: jest.Mock; softDeleteById: jest.Mock; recordEventAndAudit: jest.Mock };
  redisCache: { buildKey: jest.Mock; set: jest.Mock };
}

export async function createWorkoutPlanManagementHarness(): Promise<WorkoutPlanManagementHarness> {
  const readRepo = { findPaginated: jest.fn(), findById: jest.fn(), countActiveAssignments: jest.fn().mockResolvedValue(0) };
  const writeRepo = { lockActiveById: jest.fn(), insertPlan: jest.fn(), updatePlanById: jest.fn(), softDeleteById: jest.fn(), recordEventAndAudit: jest.fn() };
  const redisCache = { buildKey: jest.fn((...parts: string[]) => parts.join(':')), set: jest.fn().mockResolvedValue(undefined) };

  const moduleRef = await Test.createTestingModule({
    providers: [
      ManagerWorkoutPlanManagementQueryService,
      ManagerWorkoutPlanManagementOrchestratorService,
      { provide: ManagerWorkoutPlanManagementReadRepository, useValue: readRepo },
      { provide: ManagerWorkoutPlanManagementWriteRepository, useValue: writeRepo },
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
    queryService: moduleRef.get(ManagerWorkoutPlanManagementQueryService),
    orchestrator: moduleRef.get(ManagerWorkoutPlanManagementOrchestratorService),
    readRepo, writeRepo, redisCache,
  };
}
