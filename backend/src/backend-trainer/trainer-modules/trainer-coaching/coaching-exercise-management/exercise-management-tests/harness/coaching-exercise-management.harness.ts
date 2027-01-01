// RESPONSIBILITY: Standalone NestJS testing module builder for coaching-exercise-management (Rule 0A.2, 14-Gate #8).
// FLOW: Unit/contract specs -> createTrainerExerciseTestHarness() -> isolated controllers & services.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { TrainerExerciseCommandController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-controllers/trainer-coaching-exercise-management-command.controller';
import { TrainerExerciseQueryController } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-controllers/trainer-coaching-exercise-management-query.controller';
import { TrainerExerciseReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-repositories/trainer-coaching-exercise-management-read.repository';
import { TrainerExerciseWriteRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-repositories/trainer-coaching-exercise-management-write.repository';
import { TrainerExerciseOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-services/trainer-coaching-exercise-management-orchestrator.service';
import { TrainerExerciseQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-services/trainer-coaching-exercise-management-query.service';

import type { TestingModule } from '@nestjs/testing';

export interface TrainerExerciseHarnessOverrides {
  tenantDbManager: Partial<TenantDataSourceManagerService>;
  tenantContext: Partial<TenantContextService>;
  unitOfWork: Partial<UnitOfWorkService>;
  idempotency: Partial<IdempotencyService>;
}

/** Compiles an isolated TestingModule containing ONLY coaching-exercise-management components. */
export async function createTrainerExerciseTestHarness(overrides: TrainerExerciseHarnessOverrides): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [TrainerExerciseQueryController, TrainerExerciseCommandController],
    providers: [
      TrainerExerciseReadRepository,
      TrainerExerciseWriteRepository,
      TrainerExerciseQueryService,
      TrainerExerciseOrchestratorService,
      { provide: TenantDataSourceManagerService, useValue: overrides.tenantDbManager },
      { provide: TenantContextService, useValue: overrides.tenantContext },
      { provide: UnitOfWorkService, useValue: overrides.unitOfWork },
      { provide: IdempotencyService, useValue: overrides.idempotency },
    ],
  }).compile();
}
