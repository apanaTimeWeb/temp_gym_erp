// RESPONSIBILITY: Isolated NestJS test harness wiring trainer-schedule with mocked core infra (Gate 8, Rule 112).
import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { ManagerTrainerScheduleReadRepository } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-repositories/manager-trainer-schedule-read.repository';
import { ManagerTrainerScheduleWriteRepository } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-repositories/manager-trainer-schedule-write.repository';
import { ManagerTrainerScheduleOrchestratorService } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-services/manager-trainer-schedule-orchestrator.service';
import { ManagerTrainerScheduleQueryService } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-services/manager-trainer-schedule-query.service';
import {
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
  HARNESS_REQUEST_ID,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-tests/harness/trainer-schedule.seed';

export interface TrainerScheduleHarness {
  queryService: ManagerTrainerScheduleQueryService;
  orchestrator: ManagerTrainerScheduleOrchestratorService;
  readRepo: {
    findBranchTrainers: jest.Mock;
    findShifts: jest.Mock;
    findShiftById: jest.Mock;
    fetchWeeklySessionMetrics: jest.Mock;
    doesTrainerExistInBranch: jest.Mock;
    hasOverlappingActiveShift: jest.Mock;
  };
  writeRepo: {
    lockActiveById: jest.Mock;
    lockTrainerStaffRow: jest.Mock;
    insertShift: jest.Mock;
    updateShiftById: jest.Mock;
    softDeleteById: jest.Mock;
    recordEventAndAudit: jest.Mock;
  };
  redisCache: { buildKey: jest.Mock; set: jest.Mock };
}

export async function createTrainerScheduleHarness(): Promise<TrainerScheduleHarness> {
  const readRepo = {
    findBranchTrainers: jest.fn(), findShifts: jest.fn(), findShiftById: jest.fn(),
    fetchWeeklySessionMetrics: jest.fn(), doesTrainerExistInBranch: jest.fn(), hasOverlappingActiveShift: jest.fn(),
  };
  const writeRepo = {
    lockActiveById: jest.fn(), lockTrainerStaffRow: jest.fn(), insertShift: jest.fn(),
    updateShiftById: jest.fn(), softDeleteById: jest.fn(), recordEventAndAudit: jest.fn(),
  };
  const redisCache = { buildKey: jest.fn((...parts: string[]) => parts.join(':')), set: jest.fn().mockResolvedValue(undefined) };

  const moduleRef = await Test.createTestingModule({
    providers: [
      ManagerTrainerScheduleQueryService,
      ManagerTrainerScheduleOrchestratorService,
      { provide: ManagerTrainerScheduleReadRepository, useValue: readRepo },
      { provide: ManagerTrainerScheduleWriteRepository, useValue: writeRepo },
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
    queryService: moduleRef.get(ManagerTrainerScheduleQueryService),
    orchestrator: moduleRef.get(ManagerTrainerScheduleOrchestratorService),
    readRepo, writeRepo, redisCache,
  };
}
