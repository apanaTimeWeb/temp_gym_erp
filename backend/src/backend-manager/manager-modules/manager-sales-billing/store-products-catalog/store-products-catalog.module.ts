// RESPONSIBILITY: Autonomous Tier 4 feature module wiring store-products-catalog controllers, services & repositories (Rules 0E, 0H, 0I).
// FLOW: ManagerSalesBillingModule imports StoreProductsCatalogModule (zero exports, zero sibling imports).

import { Module } from '@nestjs/common';

import { ManagerStoreProductsCatalogCommandController } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-controllers/manager-store-products-catalog-command.controller';
import { ManagerStoreProductsCatalogQueryController } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-controllers/manager-store-products-catalog-query.controller';
import { ManagerStoreProductsCatalogReadRepository } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-repositories/manager-store-products-catalog-read.repository';
import { ManagerStoreProductsCatalogWriteRepository } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-repositories/manager-store-products-catalog-write.repository';
import { ManagerStoreProductsCatalogOrchestratorService } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-services/manager-store-products-catalog-orchestrator.service';
import { ManagerStoreProductsCatalogQueryService } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-services/manager-store-products-catalog-query.service';
import { ManagerStoreProductsStockAdjustService } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-services/manager-store-products-stock-adjust.service';

/** Standalone feature module for manager store product catalog CRUD and summary KPIs. */
@Module({
  controllers: [
    ManagerStoreProductsCatalogQueryController,
    ManagerStoreProductsCatalogCommandController,
  ],
  providers: [
    ManagerStoreProductsCatalogReadRepository,
    ManagerStoreProductsCatalogWriteRepository,
    ManagerStoreProductsCatalogQueryService,
    ManagerStoreProductsCatalogOrchestratorService,
    ManagerStoreProductsStockAdjustService,
  ],
})
export class StoreProductsCatalogModule {}
