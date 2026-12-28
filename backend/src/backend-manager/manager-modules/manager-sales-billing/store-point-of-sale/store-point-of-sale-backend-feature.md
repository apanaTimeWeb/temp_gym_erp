---
role: manager
domain: manager-sales-billing
submodule: store-point-of-sale
route_prefix: /api/v1/manager/store
mode: command
owned_tables: []
core_slots: 4/7
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Backend Feature Specification — `store-point-of-sale`

## 1. Module Purpose
Atomic retail point-of-sale checkout endpoint for branch managers creating paid store orders with live inventory decrement, matching `frontend_manager/manager_sales_billing/store_point_of_sale` 1:1.

## 2. Owned Lifecycle & Scope
Owns `POST /api/v1/manager/store/orders` exclusively. Catalog reads/CRUD stay in `store-products-catalog` and order history reads stay in `store-order-management`.

## 3. API Routes (Exact 1:1 Ownership)
- `POST /api/v1/manager/store/orders` (`@Idempotent()`, requires UUIDv4 `Idempotency-Key` header).

## 4. DTO & Validation Rules
`CreateStorePosOrderDto`: `items` (1..100, UUID `productId`, int `qty` 1..1000), `method` (normalized to DB enum), optional `notes` (<=500), `customerName` (<=120), `customerId` (UUID verified in branch). Optional `price`/`total`/`status` accepted strictly for FE compatibility and ignored server-side.

## 5. Authorization & RBAC
Class-level `@Roles(UserRole.MANAGER)` + `@ApiBearerAuth('jwt')` + explicit actor check (`401 STORE.POS.UNAUTHENTICATED`).

## 6. Multi-Tenancy & DB Isolation
Reads `gymId`/`branchId` strictly from `TenantContextService`. All reads/locks/updates/inserts predicate `gym_id`, `branch_id`, and `deleted_at IS NULL`.

## 7. Server-Side Authoritative Pricing (Rule 109)
Never trusts client `price`, `total`, or `status`. Computes `unit_price_minor`, `line_total_minor`, and `total_minor` strictly from locked `TENANT_DB.store_products` rows in safe integer minor units. Rejects mixed currencies (`400`) and integer overflow (`400`).

## 8. Concurrency & Deadlock Prevention
Cart duplicate `productId` rows are merged and sorted ascending by UUID before `SELECT ... ORDER BY "id" ASC FOR UPDATE`. Stock decrement double-checks `"stock_qty" >= $qty` in `UPDATE ... RETURNING`.

## 9. Idempotency (Rule 103)
Protected by durable PostgreSQL `IdempotencyService.executeOnce` scoped by actor + tenant + branch + endpoint + UUIDv4 key. Payload mismatch yields `409`; exact retry replays original response with `x-cache: IDEMPOTENCY_HIT`.

## 10. Database Ownership (Rule 39A)
Zero own DDL/migrations. Uses parameterized SQL against `store_products`, `store_orders`, `store_order_items`, `tenant_settings`, and `members` with zero sibling entity imports.

## 11. Transactions & Outbox (Rules 8A.1, 30, 50)
Product lock, stock decrement, order header insert, line items insert, `EventsOutboxEntity` (`STORE.ORDER.CREATED`), and redacted `AuditLogEntity` commit atomically inside a single `UnitOfWorkService.execute` transaction.

## 12. Coupling & Isolation (Rule 0A.2)
Zero sibling imports, zero barrels, zero `forRoot()`, `4/7` core slots consumed.

## 13. Error Handling & Safe Leakage Prevention
Known domain `HttpException`s (`401/400/404/409`) rethrow cleanly; PG `23505` maps to `409 STORE.POS.ORDER_NUMBER_CONFLICT`; unexpected errors log `requestId` server-side and return `500 STORE.POS.CHECKOUT_FAILED`.

## 14. Status & Contract Conflicts
- `SOURCE_CONFLICT`: FE MSW returns `status: 'COMPLETED'`, while authoritative DB `store_orders_status_enum` persists `'PAID'` (`return_status: 'NONE'`).
- `CONTRACT_MISSING` (FE §19): Hardcoded preview coupons (`WELCOME10`, `FIT20`, `FLAT500`) have no server coupon API — not applied to settlement total.
- `CONTRACT_MISSING`: No `customer_name` column exists on `store_orders`; optional `customerName` is prefixed into `notes` (bounded to 500 chars) and omitted from outbox/audit payloads.

## 15. Payment Method Normalization
Normalizes FE labels (`Cash`, `UPI`, `Card`, `NetBanking`, `Online Gateway`, `Cheque`) to DB CHECK values (`CASH`, `UPI`, `CARD`, `BANK_TRANSFER`, `CHEQUE`, `ONLINE_GATEWAY`). Unsupported methods fail `400`.

## 16. Order Number Generation (Rule 71)
Generates `POS-YYYYMMDD-<8HEX>` anchored to tenant IANA `business_timezone` (fallback `Asia/Kolkata`).

## 17. Events & PII Redaction
`STORE.ORDER.CREATED` payload contains only `{ orderId, orderNumber, totalMinor, currency, method, itemCount }` — zero customer name/phone PII.

## 18. Rate Limiting
`@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)`.

## 19. Localization (EN / HI)
Co-located `store-point-of-sale-locales/{en,hi}/manager-store-point-of-sale-{messages,errors}.json`. Stable codes remain untranslated.

## 20. Test & Harness Coverage
Unit/contract specs, 8-state scenario catalog, and isolated harness under `store-point-of-sale-tests/`. Live PG/Redis concurrency tests remain `DEFERRED_TO_HOST_RUNTIME`.

## 21. Cache Invalidation Note
Emits `STORE.ORDER.CREATED` so catalog cache subscribers can invalidate stock views without sibling key coupling.

## 22. Versioning & History
Created as Unit 29 of `backend-manager` incremental 1:1 implementation. Completes 4/4 submodules inside `manager-sales-billing`.
