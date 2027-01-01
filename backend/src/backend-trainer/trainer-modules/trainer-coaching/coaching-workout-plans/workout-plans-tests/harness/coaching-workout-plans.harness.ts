// RESPONSIBILITY: Offline NestJS testing harness factory for coaching-workout-plans (14-Gate Freeze #8).
// FLOW: Unit/contract specs -> createWorkoutPlansHarness() -> isolated Nest providers with mocked host core slots.

import { Test } from '@nestjs/testing';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { TrainerWorkoutPlanCommandController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-controllers/trainer-coaching-workout-plans-command.controller';
import { TrainerWorkoutPlanQueryController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-controllers/trainer-coaching-workout-plans-query.controller';
import { TrainerWorkoutPlanReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-repositories/trainer-coaching-workout-plans-read.repository';
import { TrainerWorkoutPlanWriteRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-repositories/trainer-coaching-workout-plans-write.repository';
import { TrainerWorkoutPlanOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-services/trainer-coaching-workout-plans-orchestrator.service';
import { TrainerWorkoutPlanQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-services/trainer-coaching-workout-plans-query.service';
import {
  HARNESS_WORKOUT_ACTOR_ID,
  HARNESS_WORKOUT_BRANCH_ID,
  HARNESS_WORKOUT_GYM_ID,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-tests/harness/coaching-workout-plans.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { IdempotencyExecutionInput } from '@/infrastructure/redis/idempotency.service';
import type { TestingModule } from '@nestjs/testing';
import type { DataSource, EntityManager } from 'typeorm';

export interface WorkoutPlansHarness {
  moduleRef: TestingModule;
  actor: AuthenticatedActor;
  readRepo: jest.Mocked<TrainerWorkoutPlanReadRepository>;
  writeRepo: jest.Mocked<TrainerWorkoutPlanWriteRepository>;
  idempotency: { executeOnce: jest.Mock };
}

export async function createWorkoutPlansHarness(): Promise<WorkoutPlansHarness> {
  const actor: AuthenticatedActor = {
    userId: HARNESS_WORKOUT_ACTOR_ID,
    role: UserRole.TRAINER,
    deviceSessionId: '00000000-0000-4000-8000-000000000099',
    permVersion: 1,
  };
  const readRepo = {
    findTrainerStaffByUserId: jest.fn(),
    findPlans: jest.fn(),
    findPlanById: jest.fn(),
    doesTitleExist: jest.fn(),
    findAssignedMembers: jest.fn(),
    findAuthorizedMemberIds: jest.fn(),
  } as unknown as jest.Mocked<TrainerWorkoutPlanReadRepository>;
  const writeRepo = {
    insertPlan: jest.fn(),
    updatePlan: jest.fn(),
    softDeletePlan: jest.fn(),
    upsertMemberAssignments: jest.fn(),
    recordEventAndAudit: jest.fn(),
  } as unknown as jest.Mocked<TrainerWorkoutPlanWriteRepository>;
  const idempotency = {
    executeOnce: jest.fn(
      async <T>(
        _input: IdempotencyExecutionInput,
        handler: () => Promise<{ statusCode: number; body: T }>,
      ) => {
        const outcome = await handler();
        return { statusCode: outcome.statusCode, replayed: false, body: outcome.body };
      },
    ),
  };
  const unitOfWork = {
    execute: jest.fn(
      async <T>(_ds: DataSource, fn: (session: { manager: EntityManager }) => Promise<T>): Promise<T> =>
        fn({ manager: { query: jest.fn().mockResolvedValue([]) } as unknown as EntityManager }),
    ),
  };
  const tenantDbManager = {
    getCurrentTenantDataSource: jest.fn(async () => ({ manager: {} } as unknown as DataSource)),
  };
  const tenantContext = {
    getGymId: jest.fn(() => HARNESS_WORKOUT_GYM_ID),
    getTenantScope: jest.fn(() => ({ gymId: HARNESS_WORKOUT_GYM_ID, branchId: HARNESS_WORKOUT_BRANCH_ID })),
    getRequestId: jest.fn(() => '00000000-0000-4000-8000-000000000701'),
  };

  const moduleRef = await Test.createTestingModule({
    controllers: [TrainerWorkoutPlanQueryController, TrainerWorkoutPlanCommandController],
    providers: [
      TrainerWorkoutPlanQueryService,
      TrainerWorkoutPlanOrchestratorService,
      { provide: TenantDataSourceManagerService, useValue: tenantDbManager },
      { provide: TrainerWorkoutPlanReadRepository, useValue: readRepo },
      { provide: TrainerWorkoutPlanWriteRepository, useValue: writeRepo },
      { provide: IdempotencyService, useValue: idempotency },
      { provide: UnitOfWorkService, useValue: unitOfWork },
      { provide: TenantContextService, useValue: tenantContext },
    ],
  }).compile();

  return { moduleRef, actor, readRepo, writeRepo, idempotency };
}
