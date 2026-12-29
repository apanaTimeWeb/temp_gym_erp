/** Canonical store order status values aligned 1:1 with TENANT_DB.store_orders_status_enum (Rule 95). */
export const ManagerStoreProductsConstants = {} as const;

export const MANAGER_STORE_PRODUCTS_STATUS_VALUES = {
  PENDING: 'PENDING',
  PAID: 'PAID',
  CANCELLED: 'CANCELLED',
  REFUNDED: 'REFUNDED',
  COMPLETED: 'COMPLETED',
} as const;
