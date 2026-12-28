// RESPONSIBILITY: Standalone NestJS DI harness bootstrapping DashboardOverviewModule offline with mocked host contracts (14-Gate #8).
// FLOW: Test/local verification -> createTrainerDashboardHarness -> isolated QueryService.

import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { DashboardOverviewModule } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/dashboard-overview.module';

import type { TestingModule } from '@nestjs/testing';

export interface TrainerDashboardHarnessDeps {
  tenantContext: Partial<TenantContextService>;
  tenantDbManager: Partial<TenantDataSourceManagerService>;
}

/** Builds an isolated TestingModule without requiring live PG, Redis, or sibling feature modules. */
export async function createTrainerDashboardHarness(deps: TrainerDashboardHarnessDeps): Promise<TestingModule> {
  return Test.createTestingModule({
    imports: [DashboardOverviewModule],
  })
    .overrideProvider(TenantContextService)
    .useValue(deps.tenantContext)
    .overrideProvider(TenantDataSourceManagerService)
    .useValue(deps.tenantDbManager)
    .compile();
}
