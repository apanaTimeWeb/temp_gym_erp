# Forbidden Actions — `store-order-management`

1. **Read-Only Ownership Boundary:** NEVER add `POST`/`PATCH`/`DELETE` order mutations here; order creation belongs strictly to sibling `store-point-of-sale/`.
2. **No Sibling Imports (Rule 0A.2):** NEVER import from `store-products-catalog/`, `store-point-of-sale/`, or `sales-overview/`.
3. **No Invented Payment Methods (Gate 1.03):** NEVER default `NULL` DB `method` to `'CASH'`; serialize honestly to `'UNSPECIFIED'`.
4. **No N+1 Line-Item Queries (Rule 89):** ALWAYS fetch line items via batched `ANY($3::uuid[])` query.
5. **No Silent DB Fallbacks (Gate 1.03):** NEVER return `{ orders: [], total: 0 }` on PostgreSQL failures; throw `StoreOrderQueryFailedException`.
6. **No Barrel Files or `.forRoot()` (Rules 0E, 84):** Zero `index.ts` re-exports or global bootstraps.
