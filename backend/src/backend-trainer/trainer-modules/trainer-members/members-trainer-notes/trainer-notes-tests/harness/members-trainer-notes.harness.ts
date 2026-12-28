// RESPONSIBILITY: Standalone NestJS testing module builder for members-trainer-notes (Rule 0A.2, 14-Gate #8).
// FLOW: Unit/contract specs -> createTrainerNotesTestHarness() -> isolated controllers & services.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { TrainerNotesCommandController } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-controllers/trainer-members-trainer-notes-command.controller';
import { TrainerNotesQueryController } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-controllers/trainer-members-trainer-notes-query.controller';
import { TrainerNotesReadRepository } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-repositories/trainer-members-trainer-notes-read.repository';
import { TrainerNotesWriteRepository } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-repositories/trainer-members-trainer-notes-write.repository';
import { TrainerNotesOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-services/trainer-members-trainer-notes-orchestrator.service';
import { TrainerNotesQueryService } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-services/trainer-members-trainer-notes-query.service';

import type { TestingModule } from '@nestjs/testing';

export interface TrainerNotesHarnessOverrides {
  tenantDbManager: Partial<TenantDataSourceManagerService>;
  tenantContext: Partial<TenantContextService>;
  unitOfWork: Partial<UnitOfWorkService>;
  idempotency: Partial<IdempotencyService>;
}

/** Compiles an isolated TestingModule containing ONLY members-trainer-notes components. */
export async function createTrainerNotesTestHarness(overrides: TrainerNotesHarnessOverrides): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [TrainerNotesQueryController, TrainerNotesCommandController],
    providers: [
      TrainerNotesReadRepository,
      TrainerNotesWriteRepository,
      TrainerNotesQueryService,
      TrainerNotesOrchestratorService,
      { provide: TenantDataSourceManagerService, useValue: overrides.tenantDbManager },
      { provide: TenantContextService, useValue: overrides.tenantContext },
      { provide: UnitOfWorkService, useValue: overrides.unitOfWork },
      { provide: IdempotencyService, useValue: overrides.idempotency },
    ],
  }).compile();
}
