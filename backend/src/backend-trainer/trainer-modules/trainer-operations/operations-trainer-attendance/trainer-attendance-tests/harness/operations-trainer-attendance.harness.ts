// RESPONSIBILITY: Standalone NestJS DI harness bootstrapping OperationsTrainerAttendanceModule offline with mocked host contracts (14-Gate #8).
// FLOW: Test/local verification -> createTrainerAttendanceHarness -> isolated QueryService + OrchestratorService.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { OperationsTrainerAttendanceModule } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/operations-trainer-attendance.module';

import type { TestingModule } from '@nestjs/testing';

export interface TrainerAttendanceHarnessDeps {
  tenantContext: Partial<TenantContextService>;
  tenantDbManager: Partial<TenantDataSourceManagerService>;
  unitOfWork: Partial<UnitOfWorkService>;
  idempotency: Partial<IdempotencyService>;
}

/** Builds an isolated TestingModule without requiring live PG, Redis, or sibling feature modules. */
export async function createTrainerAttendanceHarness(
  deps: TrainerAttendanceHarnessDeps,
): Promise<TestingModule> {
  return Test.createTestingModule({
    imports: [OperationsTrainerAttendanceModule],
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
