// RESPONSIBILITY: Internal TENANT_DB row types and canonical API response contracts for sales-store-sales.
// FLOW: ReadRepository -> Mapper -> QueryService -> QueryController.

import type { SALES_STORE_RANGES } from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-constants/admin-sales-store-sales.constants';

export type SalesStoreRange = (typeof SALES_STORE_RANGES)[number];

export interface SalesStoreWindow {
  readonly range: SalesStoreRange;
  readonly startDate: string;
  readonly endDate: string;
  readonly timezone: string;
}

export interface SalesStoreOrderRawRow {
  readonly id: string;
  readonly orderNumber: string;
  readonly branchId: string;
  readonly memberId: string | null;
  readonly memberPhone: string | null;
  readonly totalMinor: string;
  readonly currencyCode: string;
  readonly method: string | null;
  readonly status: string;
  readonly createdAt: string;
}

export interface SalesStoreOrderItemRawRow {
  readonly orderId: string;
  readonly id: string;
  readonly quantity: number;
  readonly unitPriceMinor: string;
  readonly lineTotalMinor: string;
  readonly productName: string;
}

export interface SalesStoreProductRawRow {
  readonly id: string;
  readonly sku: string;
  readonly name: string;
  readonly category: string;
  readonly priceMinor: string;
  readonly currencyCode: string;
  readonly stockQty: number;
  readonly isActive: boolean;
}

export interface SalesStoreSummaryRaw {
  readonly totalProducts: number;
  readonly totalOrders: number;
  readonly totalRevenueMinor: string;
  readonly currencyCode: string | null;
  readonly hasMixedCurrencies?: boolean;
  readonly lowStockProducts: SalesStoreProductRawRow[];
}

export interface SalesStoreOrderItemView {
  readonly id: string;
  readonly qty: number;
  readonly price: number;
  readonly priceMinor: string;
  readonly lineTotalMinor: string;
  readonly product: { readonly name: string };
}

export interface SalesStoreOrderView {
  readonly id: string;
  readonly orderNumber: string;
  readonly total: number;
  readonly totalMinor: string;
  readonly currencyCode: string;
  readonly method: string;
  readonly methodAvailable: boolean;
  readonly status: string;
  readonly branchId: string;
  readonly customerId?: string;
  readonly customerPhone?: string;
  readonly createdAt: string;
  readonly items: SalesStoreOrderItemView[];
}

export interface SalesStoreProductView {
  readonly id: string;
  readonly sku: string;
  readonly name: string;
  readonly category: string;
  readonly categoryAvailable: boolean;
  readonly price: number;
  readonly priceMinor: string;
  readonly currencyCode: string;
  readonly stock: number;
  readonly isActive: boolean;
}

export interface SalesStoreSummaryView {
  readonly currencyCode?: string;
  readonly hasMixedCurrencies?: boolean;
  readonly totalProducts: number;
  readonly totalOrders: number;
  readonly totalRevenue: number;
  readonly totalRevenueMinor: string;
  readonly lowStockProducts: SalesStoreProductView[];
}

export interface SalesStorePaginationMeta {
  readonly page: number;
  readonly limit: number;
  readonly total: number;
  readonly totalPages: number;
}

export interface SalesStoreOrdersDataView {
  readonly orders: SalesStoreOrderView[];
  readonly total: number;
  readonly meta: SalesStorePaginationMeta;
}

export type SalesStoreOrdersResult = {
  readonly success: true;
  readonly message: string;
  readonly data: SalesStoreOrdersDataView;
  readonly requestId: string;
};

export type SalesStoreSummaryResult = {
  readonly success: true;
  readonly message: string;
  readonly data: { readonly summary: SalesStoreSummaryView };
  readonly requestId: string;
};
