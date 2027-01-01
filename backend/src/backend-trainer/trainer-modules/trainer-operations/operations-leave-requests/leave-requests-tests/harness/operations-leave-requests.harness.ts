// RESPONSIBILITY: Standalone NestJS DI harness bootstrapping OperationsLeaveRequestsModule offline with mocked host contracts (14-Gate #8).
// FLOW: Test/local verification -> createTrainerLeavesHarness -> isolated QueryService + OrchestratorService.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { OperationsLeaveRequestsModule } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/operations-leave-requests.module';

import type { TestingModule } from '@nestjs/testing';

export interface TrainerLeavesHarnessDeps {
  tenantContext: Partial<TenantContextService>;
  tenantDbManager: Partial<TenantDataSourceManagerService>;
  unitOfWork: Partial<UnitOfWorkService>;
  idempotency: Partial<IdempotencyService>;
}

/** Builds an isolated TestingModule without requiring live PG, Redis, or sibling feature modules. */
export async function createTrainerLeavesHarness(deps: TrainerLeavesHarnessDeps): Promise<TestingModule> {
  return Test.createTestingModule({
    imports: [OperationsLeaveRequestsModule],
  })
    .overrideProvider(TenantContextService)
    .useValue(deps.tenantContext)
    .overrideProvider(TenantDataSourceManagerService)
    .useValue(deps.tenantDbManager)
    .overrideProvider(UnitOfWorkService)
    .useValue(deps.unitOfWork)
    .overrideProvider(IdempotencyService)
    .useValue(deps.idempotency)
    .compile();
}
