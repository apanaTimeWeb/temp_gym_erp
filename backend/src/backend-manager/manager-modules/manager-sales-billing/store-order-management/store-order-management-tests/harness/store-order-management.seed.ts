// RESPONSIBILITY: Deterministic seed builders for store-order-management isolated test harness (Rule 0G-B, Gate 8).
// FLOW: Test harness & unit specs -> buildSeededOrderHeader() / buildSeededOrderItem().

import {
  StoreOrderReturnStatus,
  StoreOrderStatus,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-repositories/store-order.entity';

import type {
  StoreOrderHeaderRow,
  StoreOrderItemJoinedRow,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-types/manager-store-order-management.types';

export const HARNESS_GYM_ID = '11111111-1111-4111-8111-000000000001';
export const HARNESS_BRANCH_ID = '22222222-2222-4222-8222-000000000002';
export const HARNESS_ORDER_ID = '33333333-3333-4333-8333-000000000003';
export const HARNESS_ITEM_ID = '44444444-4444-4444-8444-000000000004';
export const HARNESS_PRODUCT_ID = '55555555-5555-4555-8555-000000000005';
export const HARNESS_REQUEST_ID = '66666666-6666-4666-8666-000000000006';

/** Builds a raw order header SQL row mimicking repository output. */
export function buildSeededOrderHeader(
  overrides: Partial<StoreOrderHeaderRow> = {},
): StoreOrderHeaderRow {
  const now = new Date('2026-12-01T10:00:00.000Z');
  return {
    id: HARNESS_ORDER_ID,
    gym_id: HARNESS_GYM_ID,
    branch_id: HARNESS_BRANCH_ID,
    member_id: null,
    order_number: 'ORD-202612-0001',
    total_minor: 450000,
    gst_amount_minor: 0,
    currency: 'INR',
    method: 'UPI',
    notes: null,
    status: StoreOrderStatus.PAID,
    return_status: StoreOrderReturnStatus.NONE,
    created_at: now,
    updated_at: now,
    ...overrides,
  };
}

/** Builds a joined line-item SQL row mimicking repository output. */
export function buildSeededOrderItem(
  overrides: Partial<StoreOrderItemJoinedRow> = {},
): StoreOrderItemJoinedRow {
  return {
    id: HARNESS_ITEM_ID,
    order_id: HARNESS_ORDER_ID,
    product_id: HARNESS_PRODUCT_ID,
    quantity: 1,
    unit_price_minor: 450000,
    line_total_minor: 450000,
    product_name: 'Whey Protein (2kg)',
    product_unit: 'Tub',
    ...overrides,
  };
}
