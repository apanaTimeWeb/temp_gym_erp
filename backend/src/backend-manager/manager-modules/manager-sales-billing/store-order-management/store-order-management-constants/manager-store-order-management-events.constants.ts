// RESPONSIBILITY: Local durable domain event constants for store-order-management (Rules 49, 50).
// FLOW: Read-only query module; owns zero emitted mutation events (order creation lives in store-point-of-sale).

/** No mutation events emitted by the read-only order-history module. */
export const MANAGER_STORE_ORDER_MANAGEMENT_EVENTS = {} as const;
