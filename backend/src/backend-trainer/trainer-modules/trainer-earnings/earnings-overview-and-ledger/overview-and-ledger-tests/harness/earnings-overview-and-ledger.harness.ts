// RESPONSIBILITY: Standalone NestJS DI harness bootstrapping EarningsOverviewAndLedgerModule offline with mocked host contracts (14-Gate #8).
// FLOW: Test/local verification -> createTrainerEarningsHarness -> isolated QueryService + OrchestratorService.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { EarningsOverviewAndLedgerModule } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/earnings-overview-and-ledger.module';

import type { TestingModule } from '@nestjs/testing';

export interface TrainerEarningsHarnessDeps {
  tenantContext: Partial<TenantContextService>;
  tenantDbManager: Partial<TenantDataSourceManagerService>;
  unitOfWork: Partial<UnitOfWorkService>;
  idempotency: Partial<IdempotencyService>;
}

/** Builds an isolated TestingModule without requiring live PG, Redis, or sibling feature modules. */
export async function createTrainerEarningsHarness(deps: TrainerEarningsHarnessDeps): Promise<TestingModule> {
  return Test.createTestingModule({
    imports: [EarningsOverviewAndLedgerModule],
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
