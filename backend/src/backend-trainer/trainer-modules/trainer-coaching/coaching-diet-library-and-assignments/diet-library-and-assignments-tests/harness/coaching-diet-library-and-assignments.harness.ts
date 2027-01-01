// RESPONSIBILITY: Offline NestJS testing harness factory for coaching-diet-library-and-assignments (14-Gate Freeze #8).
// FLOW: Unit specs -> createDietLibraryHarness() -> isolated Nest providers with mocked host core slots.

import { Test } from '@nestjs/testing';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { TrainerDietCommandController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-controllers/trainer-coaching-diet-library-and-assignments-command.controller';
import { TrainerDietQueryController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-controllers/trainer-coaching-diet-library-and-assignments-query.controller';
import { TrainerDietReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-repositories/trainer-coaching-diet-library-and-assignments-read.repository';
import { TrainerDietWriteRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-repositories/trainer-coaching-diet-library-and-assignments-write.repository';
import { TrainerDietOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-services/trainer-coaching-diet-library-and-assignments-orchestrator.service';
import { TrainerDietQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-services/trainer-coaching-diet-library-and-assignments-query.service';
import {
  HARNESS_DIET_ACTOR_ID,
  HARNESS_DIET_BRANCH_ID,
  HARNESS_DIET_GYM_ID,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-tests/harness/coaching-diet-library-and-assignments.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { IdempotencyExecutionInput } from '@/infrastructure/redis/idempotency.service';
import type { TestingModule } from '@nestjs/testing';
import type { DataSource, EntityManager } from 'typeorm';

export interface DietLibraryHarness {
  moduleRef: TestingModule;
  actor: AuthenticatedActor;
  readRepo: jest.Mocked<TrainerDietReadRepository>;
  writeRepo: jest.Mocked<TrainerDietWriteRepository>;
  idempotency: { executeOnce: jest.Mock };
}

export async function createDietLibraryHarness(): Promise<DietLibraryHarness> {
  const actor: AuthenticatedActor = {
    userId: HARNESS_DIET_ACTOR_ID,
    role: UserRole.TRAINER,
    deviceSessionId: '00000000-0000-4000-8000-000000000099',
    permVersion: 1,
  };
  const readRepo = {
    findTrainerStaffByUserId: jest.fn(),
    findDietPlans: jest.fn(),
    findDietPlanById: jest.fn(),
    doesTitleExist: jest.fn(),
    findAssignedMembers: jest.fn(),
    findAuthorizedMember: jest.fn(),
  } as unknown as jest.Mocked<TrainerDietReadRepository>;
  const writeRepo = {
    insertDietPlan: jest.fn(),
    updateDietPlan: jest.fn(),
    flagDeletionRequested: jest.fn(),
    assignDietToMember: jest.fn(),
    recordEventAndAudit: jest.fn(),
  } as unknown as jest.Mocked<TrainerDietWriteRepository>;
  const idempotency = {
    executeOnce: jest.fn(
      async <T>(_input: IdempotencyExecutionInput, handler: () => Promise<{ statusCode: number; body: T }>) => {
        const outcome = await handler();
        return { statusCode: outcome.statusCode, replayed: false, body: outcome.body };
      },
    ),
  };
  const unitOfWork = {
    execute: jest.fn(async <T>(_ds: DataSource, fn: (session: { manager: EntityManager }) => Promise<T>): Promise<T> => fn({ manager: { query: jest.fn().mockResolvedValue([]) } as unknown as EntityManager })),
  };
  const tenantDbManager = {
    getCurrentTenantDataSource: jest.fn(async () => ({ manager: {} } as unknown as DataSource)),
  };
  const tenantContext = {
    getGymId: jest.fn(() => HARNESS_DIET_GYM_ID),
    getTenantScope: jest.fn(() => ({ gymId: HARNESS_DIET_GYM_ID, branchId: HARNESS_DIET_BRANCH_ID })),
    getRequestId: jest.fn(() => '00000000-0000-4000-8000-000000000801'),
  };

  const moduleRef = await Test.createTestingModule({
    controllers: [TrainerDietQueryController, TrainerDietCommandController],
    providers: [
      TrainerDietQueryService,
      TrainerDietOrchestratorService,
      { provide: TenantDataSourceManagerService, useValue: tenantDbManager },
      { provide: TrainerDietReadRepository, useValue: readRepo },
      { provide: TrainerDietWriteRepository, useValue: writeRepo },
      { provide: IdempotencyService, useValue: idempotency },
      { provide: UnitOfWorkService, useValue: unitOfWork },
      { provide: TenantContextService, useValue: tenantContext },
    ],
  }).compile();

  return { moduleRef, actor, readRepo, writeRepo, idempotency };
}
