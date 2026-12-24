// RESPONSIBILITY: Standalone NestJS DI test harness mounting BillingCouponsManagement controllers with stubbed infra.
// FLOW: Unit tests -> createCouponsHarness() -> isolated controller/service/orchestrator invocation.

import { Test, type TestingModule } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminBillingCouponsManagementCommandController } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-controllers/admin-billing-coupons-management-command.controller';
import { AdminBillingCouponsManagementQueryController } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-controllers/admin-billing-coupons-management-query.controller';
import { AdminBillingCouponsManagementReadRepository } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-repositories/admin-billing-coupons-management-read.repository';
import { AdminBillingCouponsManagementWriteRepository } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-repositories/admin-billing-coupons-management-write.repository';
import { AdminBillingCouponsManagementOrchestratorService } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-services/admin-billing-coupons-management-orchestrator.service';
import { AdminBillingCouponsManagementQueryService } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-services/admin-billing-coupons-management-query.service';

export interface CouponsHarness {
  readonly moduleRef: TestingModule;
  readonly queryController: AdminBillingCouponsManagementQueryController;
  readonly commandController: AdminBillingCouponsManagementCommandController;
}

export interface CouponsHarnessOverrides {
  readonly tenantContext?: Partial<TenantContextService>;
  readonly tenantDbManager?: Partial<TenantDataSourceManagerService>;
  readonly unitOfWork?: Partial<UnitOfWorkService>;
  readonly idempotency?: Partial<IdempotencyService>;
  readonly readRepo?: Partial<AdminBillingCouponsManagementReadRepository>;
  readonly writeRepo?: Partial<AdminBillingCouponsManagementWriteRepository>;
  readonly redisCache?: Partial<RedisCacheService>;
}

/** Compiles an isolated DI graph for `admin-billing/billing-coupons-management`. */
export async function createCouponsHarness(
  overrides: CouponsHarnessOverrides,
): Promise<CouponsHarness> {
  const moduleRef = await Test.createTestingModule({
    controllers: [
      AdminBillingCouponsManagementQueryController,
      AdminBillingCouponsManagementCommandController,
    ],
    providers: [
      AdminBillingCouponsManagementQueryService,
      AdminBillingCouponsManagementOrchestratorService,
      { provide: TenantContextService, useValue: overrides.tenantContext ?? {} },
      { provide: TenantDataSourceManagerService, useValue: overrides.tenantDbManager ?? {} },
      { provide: UnitOfWorkService, useValue: overrides.unitOfWork ?? {} },
      { provide: IdempotencyService, useValue: overrides.idempotency ?? {} },
      { provide: AdminBillingCouponsManagementReadRepository, useValue: overrides.readRepo ?? {} },
      { provide: AdminBillingCouponsManagementWriteRepository, useValue: overrides.writeRepo ?? {} },
      { provide: RedisCacheService, useValue: overrides.redisCache ?? {} },
    ],
  }).compile();

  return {
    moduleRef,
    queryController: moduleRef.get(AdminBillingCouponsManagementQueryController),
    commandController: moduleRef.get(AdminBillingCouponsManagementCommandController),
  };
}
