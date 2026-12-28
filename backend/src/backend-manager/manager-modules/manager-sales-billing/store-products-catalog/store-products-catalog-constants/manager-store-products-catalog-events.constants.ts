// RESPONSIBILITY: Local durable domain event constants for store-products-catalog (Rules 49, 50).
// FLOW: manager-sales-billing/store-products-catalog -> EVENT_REGISTRY.MANAGER -> OutboxRelayService.

/** Canonical 3-part DOMAIN.ENTITY.ACTION events emitted by store-products-catalog. */
export const MANAGER_STORE_PRODUCTS_EVENTS = {
  CREATED: 'STORE.PRODUCT.CREATED',
  UPDATED: 'STORE.PRODUCT.UPDATED',
  DELETED: 'STORE.PRODUCT.DELETED',
} as const;

export type ManagerStoreProductsEventName =
  (typeof MANAGER_STORE_PRODUCTS_EVENTS)[keyof typeof MANAGER_STORE_PRODUCTS_EVENTS];
