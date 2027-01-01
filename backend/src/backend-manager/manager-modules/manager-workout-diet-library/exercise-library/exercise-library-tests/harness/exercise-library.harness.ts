// RESPONSIBILITY: Isolated NestJS test harness wiring exercise-library with mocked core infra (Gate 8, Rule 112).
import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { ManagerExerciseLibraryReadRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-repositories/manager-exercise-library-read.repository';
import { ManagerExerciseLibraryWriteRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-repositories/manager-exercise-library-write.repository';
import { ManagerExerciseLibraryOrchestratorService } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-services/manager-exercise-library-orchestrator.service';
import { ManagerExerciseLibraryQueryService } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-services/manager-exercise-library-query.service';
import {
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
  HARNESS_REQUEST_ID,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-tests/harness/exercise-library.seed';

export interface ExerciseLibraryHarness {
  queryService: ManagerExerciseLibraryQueryService;
  orchestrator: ManagerExerciseLibraryOrchestratorService;
  readRepo: { findPaginated: jest.Mock; findById: jest.Mock };
  writeRepo: { lockActiveById: jest.Mock; insertExercise: jest.Mock; updateExerciseById: jest.Mock; softDeleteById: jest.Mock; recordEventAndAudit: jest.Mock };
  redisCache: { buildKey: jest.Mock; set: jest.Mock };
}

export async function createExerciseLibraryHarness(): Promise<ExerciseLibraryHarness> {
  const readRepo = { findPaginated: jest.fn(), findById: jest.fn() };
  const writeRepo = { lockActiveById: jest.fn(), insertExercise: jest.fn(), updateExerciseById: jest.fn(), softDeleteById: jest.fn(), recordEventAndAudit: jest.fn() };
  const redisCache = { buildKey: jest.fn((...parts: string[]) => parts.join(':')), set: jest.fn().mockResolvedValue(undefined) };

  const moduleRef = await Test.createTestingModule({
    providers: [
      ManagerExerciseLibraryQueryService,
      ManagerExerciseLibraryOrchestratorService,
      { provide: ManagerExerciseLibraryReadRepository, useValue: readRepo },
      { provide: ManagerExerciseLibraryWriteRepository, useValue: writeRepo },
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
    queryService: moduleRef.get(ManagerExerciseLibraryQueryService),
    orchestrator: moduleRef.get(ManagerExerciseLibraryOrchestratorService),
    readRepo, writeRepo, redisCache,
  };
}
