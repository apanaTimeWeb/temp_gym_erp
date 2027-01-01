# Forbidden Actions — `store-products-catalog`

1. **No Sibling Imports (Rule 0A.2):** NEVER import from `store-order-management/`, `store-point-of-sale/`, or `sales-overview/`.
2. **No Cross-Module Writes (Rule 39A):** NEVER write to `TENANT_DB.store_orders`; read-only settled aggregate for `/summary` only.
3. **No Unsettled Revenue Leakage (Rule 118):** NEVER count `PENDING`, `CANCELLED`, or `REFUNDED` orders in `totalOrders`/`totalRevenue` — filter `status = 'PAID'::store_orders_status_enum`.
4. **No Monetary Floats (Rule 109):** NEVER accept or emit floating-point prices or omit `currency`.
5. **No Dynamic Unallowlisted SQL Sorting (Rule 89):** ALWAYS map `sortBy` through `resolveSafeSortColumn()`.
6. **No Non-HTTPS Image URLs:** Block `javascript:`, `data:`, or plain `http://` URLs with `400`.
7. **No Barrel Files or `.forRoot()` (Rules 0E, 84):** Zero `index.ts` re-exports or global bootstraps.
