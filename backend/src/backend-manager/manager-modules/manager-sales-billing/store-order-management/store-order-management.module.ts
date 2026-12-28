// RESPONSIBILITY: Autonomous Tier 4 feature module wiring read-only store-order-management controller, service & repo (Rules 0E, 0H, 0I).
// FLOW: ManagerSalesBillingModule imports StoreOrderManagementModule (zero exports, zero sibling imports).

import { Module } from '@nestjs/common';

import { ManagerStoreOrderManagementQueryController } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-controllers/manager-store-order-management-query.controller';
import { ManagerStoreOrderManagementReadRepository } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-repositories/manager-store-order-management-read.repository';
import { ManagerStoreOrderManagementQueryService } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-services/manager-store-order-management-query.service';

/** Standalone read-only feature module for manager store order history. */
@Module({
  controllers: [ManagerStoreOrderManagementQueryController],
  providers: [
    ManagerStoreOrderManagementReadRepository,
    ManagerStoreOrderManagementQueryService,
  ],
})
export class StoreOrderManagementModule {}
