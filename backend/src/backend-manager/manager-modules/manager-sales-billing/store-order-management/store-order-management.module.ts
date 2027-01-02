// RESPONSIBILITY: Autonomous Tier 4 feature module wiring read-only store-order-management controller, service & repo (Rules 0E, 0H, 0I).
// FLOW: ManagerSalesBillingModule imports StoreOrderManagementModule (zero exports, zero sibling imports).

import { Module } from '@nestjs/common';

import { ManagerStoreOrderManagementCommandController } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-controllers/manager-store-order-management-command.controller';
import { ManagerStoreOrderManagementQueryController } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-controllers/manager-store-order-management-query.controller';
import { ManagerStoreOrderManagementReadRepository } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-repositories/manager-store-order-management-read.repository';
import { ManagerStoreOrderManagementLifecycleService } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-services/manager-store-order-management-lifecycle.service';
import { ManagerStoreOrderManagementQueryService } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-services/manager-store-order-management-query.service';

/** Standalone feature module for manager store order history, cancel, and return/restock. */
@Module({
  controllers: [ManagerStoreOrderManagementQueryController, ManagerStoreOrderManagementCommandController],
  providers: [
    ManagerStoreOrderManagementReadRepository,
    ManagerStoreOrderManagementQueryService,
    ManagerStoreOrderManagementLifecycleService,
  ],
})
export class StoreOrderManagementModule {}
