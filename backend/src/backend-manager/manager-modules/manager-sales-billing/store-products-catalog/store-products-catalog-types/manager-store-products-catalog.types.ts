// RESPONSIBILITY: Pure TypeScript domain, wire, filter, and repository contracts for store-products-catalog (Rules 0H, 82A, 109).
// FLOW: Domain/Repository/Mapper/Service/Controller share local typed interfaces without circular imports.

import type { PaginationMeta } from '@/core/types/pagination.types';

/** Stock availability filter options matching FE `STORE_STOCK_FILTER_OPTIONS` (+ LOW_STOCK). */
export type StoreStockFilter = 'IN_STOCK' | 'OUT_OF_STOCK' | 'LOW_STOCK';

/** Allowlisted dynamic sort fields matching FE MSW contract. */
export type StoreProductSortBy = 'name' | 'price' | 'stock' | 'createdAt';

/** Pure domain model decoupled from TypeORM entity (Rule 34). */
export interface StoreProductDomain {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly sku: string;
  readonly name: string;
  readonly category: string;
  readonly priceMinor: number;
  readonly currency: string;
  readonly stockQty: number;
  readonly isActive: boolean;
  readonly description: string | null;
  readonly imageUrl: string | null;
  readonly unit: string | null;
  readonly barcode: string | null;
  readonly costPriceMinor: number | null;
  readonly reorderThreshold: number;
  readonly createdById: string | null;
  readonly updatedById: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/** Wire JSON representation matching FE `productSchema` 1:1 (+ Rule 109 currency). */
export interface StoreProductWire {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly price: number;
  readonly stock: number;
  readonly isActive: boolean;
  readonly currency: string;
  readonly sku: string;
  readonly reorderThreshold: number;
  readonly description?: string;
  readonly imageUrl?: string;
  readonly unit?: string;
  readonly barcode?: string;
  readonly costPrice?: number;
}

/** Store summary aggregate matching FE `storeSummarySchema` 1:1 (+ Rule 109 currency). */
export interface StoreSummaryWire {
  readonly totalProducts: number;
  readonly totalOrders: number;
  readonly totalRevenue: number;
  readonly lowStockProducts: StoreProductWire[];
  readonly currency: string;
}

/** Paginated list payload matching FE `dataSchema: { products, total }` + PaginationMeta. */
export interface StoreProductListServiceResult {
  readonly data: { readonly products: StoreProductWire[]; readonly total: number };
  readonly meta: PaginationMeta;
}

/** Delete result payload matching FE `deleteProduct` schema. */
export interface StoreProductDeleteResultWire {
  readonly id: string;
}

/** Filter parameters passed to read repository. */
export interface StoreProductListFilter {
  readonly gymId: string;
  readonly branchId: string;
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
  readonly category?: string;
  readonly stock?: StoreStockFilter;
  readonly sortBy: StoreProductSortBy;
  readonly sortOrder: 'ASC' | 'DESC';
}

/** Input contract for atomic outbox + audit_logs persistence. */
export interface StoreProductAuditEventInput {
  readonly eventName: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly aggregateId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
  readonly eventPayload: Record<string, unknown>;
}
