// RESPONSIBILITY: Standalone NestJS test harness factory for store-point-of-sale (Gate 8).
// FLOW: Jest unit specs -> instantiates command controller & orchestrator with mocked core services.

import { ManagerStorePointOfSaleCommandController } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-controllers/manager-store-point-of-sale-command.controller';
import { ManagerStorePointOfSaleWriteRepository } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-repositories/manager-store-point-of-sale-write.repository';
import { ManagerStorePointOfSaleLedgerCouponService } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-services/manager-store-point-of-sale-ledger-coupon.service';
import { ManagerStorePointOfSaleOrchestratorService } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-services/manager-store-point-of-sale-orchestrator.service';

import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import type { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

export interface StorePosHarnessDeps {
  tenantContext: jest.Mocked<Pick<TenantContextService, 'getGymId' | 'getBranchId' | 'getRequestId'>>;
  tenantDbManager: jest.Mocked<Pick<TenantDataSourceManagerService, 'getCurrentTenantDataSource'>>;
  unitOfWork: jest.Mocked<Pick<UnitOfWorkService, 'execute'>>;
  idempotency: jest.Mocked<Pick<IdempotencyService, 'executeOnce'>>;
  writeRepo: jest.Mocked<ManagerStorePointOfSaleWriteRepository>;
}

/** Instantiates isolated POS controller and orchestrator. */
export function createStorePosTestHarness(deps: StorePosHarnessDeps): {
  orchestrator: ManagerStorePointOfSaleOrchestratorService;
  commandController: ManagerStorePointOfSaleCommandController;
} {
  const orchestrator = new ManagerStorePointOfSaleOrchestratorService(
    deps.tenantContext as unknown as TenantContextService,
    deps.tenantDbManager as unknown as TenantDataSourceManagerService,
    deps.unitOfWork as unknown as UnitOfWorkService,
    deps.idempotency as unknown as IdempotencyService,
    deps.writeRepo,
  );
  const ledgerCoupon = {
    validateCoupon: jest.fn(),
    redeemCouponLocked: jest.fn(),
    postBalancedPosSaleLedger: jest.fn(),
  } as unknown as ManagerStorePointOfSaleLedgerCouponService;
  return {
    orchestrator,
    commandController: new ManagerStorePointOfSaleCommandController(orchestrator, ledgerCoupon),
  };
}
