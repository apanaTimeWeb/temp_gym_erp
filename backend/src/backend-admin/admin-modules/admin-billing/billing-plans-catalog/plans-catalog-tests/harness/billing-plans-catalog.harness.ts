// RESPONSIBILITY: Standalone NestJS DI test harness mounting BillingPlansCatalog controllers with stubbed infra.
// FLOW: Unit tests -> createPlansHarness() -> isolated controller/service/orchestrator invocation.

import { Test, type TestingModule } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminBillingPlansCatalogCommandController } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-controllers/admin-billing-plans-catalog-command.controller';
import { AdminBillingPlansCatalogQueryController } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-controllers/admin-billing-plans-catalog-query.controller';
import { AdminBillingPlansCatalogReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-repositories/admin-billing-plans-catalog-read.repository';
import { AdminBillingPlansCatalogWriteRepository } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-repositories/admin-billing-plans-catalog-write.repository';
import { AdminBillingPlansCatalogChangeRequestsService } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-services/admin-billing-plans-catalog-change-requests.service';
import { AdminBillingPlansCatalogOrchestratorService } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-services/admin-billing-plans-catalog-orchestrator.service';
import { AdminBillingPlansCatalogQueryService } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-services/admin-billing-plans-catalog-query.service';

export interface PlansHarness {
  readonly moduleRef: TestingModule;
  readonly queryController: AdminBillingPlansCatalogQueryController;
  readonly commandController: AdminBillingPlansCatalogCommandController;
}

export interface PlansHarnessOverrides {
  readonly tenantContext?: Partial<TenantContextService>;
  readonly tenantDbManager?: Partial<TenantDataSourceManagerService>;
  readonly unitOfWork?: Partial<UnitOfWorkService>;
  readonly idempotency?: Partial<IdempotencyService>;
  readonly readRepo?: Partial<AdminBillingPlansCatalogReadRepository>;
  readonly writeRepo?: Partial<AdminBillingPlansCatalogWriteRepository>;
  readonly redisCache?: Partial<RedisCacheService>;
}

/** Compiles an isolated DI graph for `admin-billing/billing-plans-catalog`. */
export async function createPlansHarness(overrides: PlansHarnessOverrides): Promise<PlansHarness> {
  const moduleRef = await Test.createTestingModule({
    controllers: [
      AdminBillingPlansCatalogQueryController,
      AdminBillingPlansCatalogCommandController,
    ],
    providers: [
      AdminBillingPlansCatalogQueryService,
      AdminBillingPlansCatalogOrchestratorService,
      AdminBillingPlansCatalogChangeRequestsService,
      { provide: TenantContextService, useValue: overrides.tenantContext ?? {} },
      { provide: TenantDataSourceManagerService, useValue: overrides.tenantDbManager ?? {} },
      { provide: UnitOfWorkService, useValue: overrides.unitOfWork ?? {} },
      { provide: IdempotencyService, useValue: overrides.idempotency ?? {} },
      { provide: AdminBillingPlansCatalogReadRepository, useValue: overrides.readRepo ?? {} },
      { provide: AdminBillingPlansCatalogWriteRepository, useValue: overrides.writeRepo ?? {} },
      { provide: RedisCacheService, useValue: overrides.redisCache ?? {} },
    ],
  }).compile();

  return {
    moduleRef,
    queryController: moduleRef.get(AdminBillingPlansCatalogQueryController),
    commandController: moduleRef.get(AdminBillingPlansCatalogCommandController),
  };
}
