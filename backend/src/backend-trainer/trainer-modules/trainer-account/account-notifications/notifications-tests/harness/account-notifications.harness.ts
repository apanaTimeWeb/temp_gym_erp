// RESPONSIBILITY: Standalone NestJS testing module builder for account-notifications without host monolith bootstrap (Rule 0A.2, 14-Gate #8).
// FLOW: Unit/contract specs -> createAccountNotificationsTestHarness() -> isolated providers & controllers.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { TrainerAccountNotificationsCommandController } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-controllers/trainer-account-notifications-command.controller';
import { TrainerAccountNotificationsQueryController } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-controllers/trainer-account-notifications-query.controller';
import { TrainerAccountNotificationsReadRepository } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-repositories/trainer-account-notifications-read.repository';
import { TrainerAccountNotificationsWriteRepository } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-repositories/trainer-account-notifications-write.repository';
import { TrainerAccountNotificationsOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-services/trainer-account-notifications-orchestrator.service';
import { TrainerAccountNotificationsQueryService } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-services/trainer-account-notifications-query.service';

import type { TestingModule } from '@nestjs/testing';

export interface AccountNotificationsHarnessOverrides {
  tenantDbManager: Partial<TenantDataSourceManagerService>;
  tenantContext: Partial<TenantContextService>;
  unitOfWork: Partial<UnitOfWorkService>;
  idempotency: Partial<IdempotencyService>;
}

/** Compiles an isolated NestJS TestingModule containing ONLY account-notifications components and stubbed host slots. */
export async function createAccountNotificationsTestHarness(
  overrides: AccountNotificationsHarnessOverrides,
): Promise<TestingModule> {
  return Test.createTestingModule({
    controllers: [
      TrainerAccountNotificationsQueryController,
      TrainerAccountNotificationsCommandController,
    ],
    providers: [
      TrainerAccountNotificationsReadRepository,
      TrainerAccountNotificationsWriteRepository,
      TrainerAccountNotificationsQueryService,
      TrainerAccountNotificationsOrchestratorService,
      { provide: TenantDataSourceManagerService, useValue: overrides.tenantDbManager },
      { provide: TenantContextService, useValue: overrides.tenantContext },
      { provide: UnitOfWorkService, useValue: overrides.unitOfWork },
      { provide: IdempotencyService, useValue: overrides.idempotency },
    ],
  }).compile();
}
