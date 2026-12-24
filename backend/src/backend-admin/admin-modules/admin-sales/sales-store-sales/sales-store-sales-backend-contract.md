# `sales-store-sales` — Backend API Contract

## Endpoint 1: `GET /api/v1/admin/sales/store-orders`
- **Auth:** `Bearer <jwt>` (`UserRole.ADMIN`)
- **SLA Tier:** `TIER_2_STANDARD_CRUD` (`200ms`), `idempotencyRequired: false`
- **Query Params:** `page` (`1..100000`), `limit` (`1..100`), `branchId` (UUIDv4 or `'all'`), `range`, `startDate`, `endDate`, `search`, `format` (`'json' | 'rag'`)
- **200 JSON:** `{ orders: [{ id, orderNumber, total, totalMinor, currencyCode, method, methodAvailable: false, status, branchId, customerId?, customerPhone?, createdAt, items: [{ id, qty, price, priceMinor, lineTotalMinor, product: { name } }] }], total, meta }`

## Endpoint 2: `GET /api/v1/admin/sales/store-summary`
- **Auth:** `Bearer <jwt>` (`UserRole.ADMIN`)
- **SLA Tier:** `TIER_3_COMPLEX_SYNC` (`500ms`), `idempotencyRequired: false`
- **Query Params:** `branchId` (UUIDv4 or `'all'`), `range`, `startDate`, `endDate`, `search`, `format` (`'json' | 'rag'`)
- **200 JSON:** `{ summary: { currencyCode, totalProducts, totalOrders, totalRevenue, totalRevenueMinor, lowStockProducts: [{ id, sku, name, category, categoryAvailable: false, price, priceMinor, currencyCode, stock, isActive }] } }`
- **Error Codes:** `401 SALES_STORE.AUTH.UNAUTHENTICATED`, `400 SALES_STORE.RANGE.INVALID`, `404 SALES_STORE.BRANCH.NOT_FOUND`, `500 SALES_STORE.QUERY.FAILED`.
