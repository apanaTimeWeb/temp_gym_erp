// RESPONSIBILITY: Read-only query service for store product catalog list, detail, and summary KPIs (Rules 12, 39, 106).
// FLOW: QueryController -> QueryService -> ReadRepo -> Mapper -> ApiSuccess<T>.

import { Injectable, Logger } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import {
  STORE_PRODUCT_DEFAULT_CURRENCY,
  STORE_PRODUCT_LIMITS,
  STORE_PRODUCT_PATTERNS,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-constants/manager-store-products-catalog.constants';
import {
  StoreProductInvalidIdException,
  StoreProductNotFoundException,
  StoreProductQueryFailedException,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-exceptions/manager-store-products-catalog.exceptions';
import {
  toStoreProductDomain,
  toStoreProductWire,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-mappers/manager-store-products-catalog.mapper';
import { ManagerStoreProductsCatalogReadRepository } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-repositories/manager-store-products-catalog-read.repository';

import type { ManagerStoreProductsListQueryDto } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-dto/manager-store-products-catalog-query.dto';
import type {
  StoreProductListServiceResult,
  StoreProductWire,
  StoreSummaryWire,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-types/manager-store-products-catalog.types';

/** Read service enforcing tenant/branch scoping and propagating DB failures honestly. */
@Injectable()
export class ManagerStoreProductsCatalogQueryService {
  private readonly logger = new Logger(ManagerStoreProductsCatalogQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerStoreProductsCatalogReadRepository,
  ) {}

  /** Lists paginated store products returning `{ products, total }` + PaginationMeta. */
  async findAllProducts(
    query: ManagerStoreProductsListQueryDto,
  ): Promise<StoreProductListServiceResult> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? STORE_PRODUCT_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? STORE_PRODUCT_LIMITS.DEFAULT_LIMIT;

    try {
      const { entities, total } = await this.readRepo.findPaginated({
        gymId,
        branchId,
        page,
        limit,
        search: query.search,
        category: query.category,
        stock: query.stock,
        sortBy: query.sortBy ?? 'createdAt',
        sortOrder: query.sortOrder ?? 'DESC',
      });
      return {
        data: {
          products: entities.map((e) => toStoreProductWire(toStoreProductDomain(e))),
          total,
        },
        meta: buildPaginationMeta(total, page, limit),
      };
    } catch (error) {
      this.logger.error(
        `Store products list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new StoreProductQueryFailedException();
    }
  }

  /** Fetches a single product by UUID strictly scoped to caller branch. */
  async findProductByIdOrThrow(id: string): Promise<StoreProductWire> {
    if (!STORE_PRODUCT_PATTERNS.UUID.test(id)) throw new StoreProductInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const entity = await this.readRepo.findById(gymId, branchId, id);
      if (!entity) throw new StoreProductNotFoundException();
      return toStoreProductWire(toStoreProductDomain(entity));
    } catch (error) {
      if (error instanceof StoreProductNotFoundException) throw error;
      this.logger.error(
        `Store product detail failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new StoreProductQueryFailedException();
    }
  }

  /** Computes live store summary KPIs combining catalog counts + settled PAID order metrics. */
  async fetchStoreSummary(): Promise<StoreSummaryWire> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const [catalog, orders] = await Promise.all([
        this.readRepo.fetchCatalogSummary(gymId, branchId),
        this.readRepo.fetchSettledOrderMetrics(gymId, branchId),
      ]);
      return {
        totalProducts: catalog.totalProducts,
        totalOrders: orders.totalOrders,
        totalRevenue: orders.totalRevenueMinor,
        lowStockProducts: catalog.lowStockProducts.map((e) =>
          toStoreProductWire(toStoreProductDomain(e)),
        ),
        currency: STORE_PRODUCT_DEFAULT_CURRENCY,
      };
    } catch (error) {
      this.logger.error(
        `Store summary failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new StoreProductQueryFailedException();
    }
  }
}
