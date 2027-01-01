// RESPONSIBILITY: Pure TypeScript domain, SQL row, filter, and wire contracts for store-order-management (Rules 0H, 82A, 109).
// FLOW: Repository/Mapper/Service/Controller share local typed interfaces without circular imports.

import type {
  StoreOrderReturnStatus,
  StoreOrderStatus,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-repositories/store-order.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Joined line-item domain representation with read-only product name/unit. */
export interface StoreOrderItemDomain {
  readonly id: string;
  readonly productId: string;
  readonly qty: number;
  readonly unitPriceMinor: number;
  readonly lineTotalMinor: number;
  readonly productName: string;
  readonly productUnit: string | null;
}

/** Pure domain model decoupled from TypeORM entities (Rule 34). */
export interface StoreOrderDomain {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly memberId: string | null;
  readonly orderNumber: string;
  readonly totalMinor: number;
  readonly gstAmountMinor: number;
  readonly currency: string;
  readonly method: string | null;
  readonly notes: string | null;
  readonly status: StoreOrderStatus;
  readonly returnStatus: StoreOrderReturnStatus;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly items: StoreOrderItemDomain[];
}

/** Raw SQL row returned for order headers. */
export interface StoreOrderHeaderRow {
  id: string;
  gym_id: string;
  branch_id: string;
  member_id: string | null;
  order_number: string;
  total_minor: number | string;
  gst_amount_minor: number | string;
  currency: string;
  method: string | null;
  notes: string | null;
  status: StoreOrderStatus;
  return_status: StoreOrderReturnStatus;
  created_at: Date | string;
  updated_at: Date | string;
}

/** Raw SQL row returned for line items joined read-only with store_products. */
export interface StoreOrderItemJoinedRow {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number | string;
  unit_price_minor: number | string;
  line_total_minor: number | string;
  product_name: string | null;
  product_unit: string | null;
}

/** Wire line-item JSON matching FE `orderItemResponseSchema` 1:1. */
export interface StoreOrderItemWire {
  readonly id: string;
  readonly qty: number;
  readonly price: number;
  readonly product: {
    readonly name: string;
    readonly unit?: string;
  };
}

/** Wire order JSON matching FE `orderSchema` 1:1 (+ orderNumber & Rule 109 currency). */
export interface StoreOrderWire {
  readonly id: string;
  readonly orderNumber: string;
  readonly total: number;
  readonly currency: string;
  readonly method: string;
  readonly status: StoreOrderStatus;
  readonly returnStatus: StoreOrderReturnStatus;
  readonly createdAt: string;
  readonly gstAmount: number;
  readonly notes?: string;
  readonly customerId?: string;
  readonly items: StoreOrderItemWire[];
}

/** Paginated list payload matching FE `dataSchema: { orders, total }` + PaginationMeta. */
export interface StoreOrderListServiceResult {
  readonly data: { readonly orders: StoreOrderWire[]; readonly total: number };
  readonly meta: PaginationMeta;
}

/** Filter parameters passed to read repository. */
export interface StoreOrderListFilter {
  readonly gymId: string;
  readonly branchId: string;
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
  readonly method?: string;
  readonly status?: StoreOrderStatus;
  readonly startDate?: string;
  readonly endDate?: string;
  readonly sortOrder: 'ASC' | 'DESC';
}
