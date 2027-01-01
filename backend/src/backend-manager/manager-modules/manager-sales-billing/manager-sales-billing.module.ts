// RESPONSIBILITY: Tier 3 domain aggregator composing autonomous sub-modules inside manager-sales-billing (Rules 0A, 0E).
// FLOW: BackendManagerModule imports ManagerSalesBillingModule -> mounts completed sub-modules incrementally.

import { Module } from '@nestjs/common';

import { SalesOverviewModule } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview.module';
import { StoreOrderManagementModule } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management.module';
import { StorePointOfSaleModule } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale.module';
import { StoreProductsCatalogModule } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog.module';

/** Pure domain aggregator with zero business logic and zero exports. */
@Module({
  imports: [StoreProductsCatalogModule, StoreOrderManagementModule, SalesOverviewModule, StorePointOfSaleModule],
})
export class ManagerSalesBillingModule {}
