// RESPONSIBILITY: Standalone NestJS testing module builder for members-directory-and-profile (Rule 0A.2, 14-Gate #8).
// FLOW: Unit/contract specs -> createTrainerMembersTestHarness() -> isolated controllers & services.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { TrainerMembersCommandController } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-controllers/trainer-members-directory-and-profile-command.controller';
import { TrainerMembersQueryController } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-controllers/trainer-members-directory-and-profile-query.controller';
import { TrainerMembersPlansRepository } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-repositories/trainer-members-directory-and-profile-plans.repository';
import { TrainerMembersReadRepository } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-repositories/trainer-members-directory-and-profile-read.repository';
import { TrainerMembersWriteRepository } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-repositories/trainer-members-directory-and-profile-write.repository';
import { TrainerMembersOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-services/trainer-members-directory-and-profile-orchestrator.service';
import { TrainerMembersQueryService } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-services/trainer-members-directory-and-profile-query.service';

import type { TestingModule } from '@nestjs/testing';

export interface TrainerMembersHarnessOverrides {
  tenantDbManager: Partial<TenantDataSourceManagerService>;
  tenantContext: Partial<TenantContextService>;
  unitOfWork: Partial<UnitOfWorkService>;
  idempotency: Partial<IdempotencyService>;
}

/** Compiles an isolated NestJS TestingModule containing ONLY members-directory-and-profile components. */
export async function createTrainerMembersTestHarness(
  overrides: TrainerMembersHarnessOverrides,
): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [TrainerMembersQueryController, TrainerMembersCommandController],
    providers: [
      TrainerMembersReadRepository,
      TrainerMembersPlansRepository,
      TrainerMembersWriteRepository,
      TrainerMembersQueryService,
      TrainerMembersOrchestratorService,
      { provide: TenantDataSourceManagerService, useValue: overrides.tenantDbManager },
      { provide: TenantContextService, useValue: overrides.tenantContext },
      { provide: UnitOfWorkService, useValue: overrides.unitOfWork },
      { provide: IdempotencyService, useValue: overrides.idempotency },
    ],
  }).compile();
}
