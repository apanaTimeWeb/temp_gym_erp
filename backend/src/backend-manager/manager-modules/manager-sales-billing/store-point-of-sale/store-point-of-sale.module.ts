// RESPONSIBILITY: Autonomous NestJS module registering store-point-of-sale command controller, orchestrator, and write repo (Rules 0A.2, 0E).
// FLOW: ManagerSalesBillingModule imports StorePointOfSaleModule -> mounts POST /api/v1/manager/store/orders.

import { Module } from '@nestjs/common';

import { ManagerStorePointOfSaleCommandController } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-controllers/manager-store-point-of-sale-command.controller';
import { ManagerStorePointOfSaleWriteRepository } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-repositories/manager-store-point-of-sale-write.repository';
import { ManagerStorePointOfSaleLedgerCouponService } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-services/manager-store-point-of-sale-ledger-coupon.service';
import { ManagerStorePointOfSaleOrchestratorService } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-services/manager-store-point-of-sale-orchestrator.service';

/** Autonomous POS checkout sub-module with zero .forRoot() calls and zero sibling imports. */
@Module({
  controllers: [ManagerStorePointOfSaleCommandController],
  providers: [
    ManagerStorePointOfSaleWriteRepository,
    ManagerStorePointOfSaleLedgerCouponService,
    ManagerStorePointOfSaleOrchestratorService,
  ],
})
export class StorePointOfSaleModule {}
