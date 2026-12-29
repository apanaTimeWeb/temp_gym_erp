---
feature: "billing-coupons-management"
owner_role: "admin"
domain: "admin-billing"
api_version: "v1"
route_prefix: "/api/v1/admin/coupons"
db_target: "TENANT_DB"
owned_tables:
  - "coupons"
  - "coupon_redemptions"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 20
external_dependency_slots_used: 5
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-29"
---

# Billing Coupons Management — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Manages gym-level promotional coupons CRUD, lifecycle toggle (`ACTIVE <-> DISABLED`), soft-delete preserving immutable redemptions, branch-assignment validation, tenant-timezone expiry checks, and live KPIs computed strictly from real `coupon_redemptions` records.

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/coupons/kpis` | `QueryController.fetchKpis` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |
| `GET` | `/api/v1/admin/coupons/branch-references` | `QueryController.fetchBranchReferences` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |
| `GET` | `/api/v1/admin/coupons` | `QueryController.fetchCoupons` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |
| `POST` | `/api/v1/admin/coupons` | `CommandController.createCoupon` | UUIDv4 Key | `TIER_2_STANDARD_CRUD` (200ms) |
| `PATCH` | `/api/v1/admin/coupons/:id/toggle` | `CommandController.toggleCoupon` | UUIDv4 Key | `TIER_2_STANDARD_CRUD` (200ms) |
| `PATCH` | `/api/v1/admin/coupons/:id` | `CommandController.updateCoupon` | UUIDv4 Key | `TIER_2_STANDARD_CRUD` (200ms) |
| `DELETE` | `/api/v1/admin/coupons/:id` | `CommandController.deleteCoupon` | UUIDv4 Key | `TIER_2_STANDARD_CRUD` (200ms) |

Static routes (`kpis`, `branch-references`) precede root list, and `:id/toggle` precedes `:id`.

## 3. Permissions and Role Rules
`@Roles(UserRole.ADMIN)` on both controllers; missing actor context throws `401 COUPONS.AUTH.UNAUTHENTICATED`.

## 4. Multi-Tenancy & Database Isolation
`gymId` comes strictly from verified `TenantContextService.getGymId()`. Client `gymId` is never accepted or exposed. Branch IDs in `assignedGyms` are verified against `TENANT_DB.branches` for the caller `gym_id`.

## 5. Owned Schema & Migrations
- Base migration (unchanged): `1766478720000-AdminBillingCoupons-CreateCouponsTables.ts` (`coupons` + immutable `coupon_redemptions` with zero `deleted_at`).
- Forward additive migration: `1766481180000-AdminBillingCoupons-AddMetadataAndScopeColumns.ts` (`description`, `min_order_amount_minor`, `max_discount_minor`, `assigned_branch_ids`, `CHK_coupons_order_disc_nn`, `CHK_coupons_currency_iso`, `CHK_coupons_branches_arr`, `IDX_coupons_gym_status_dates`, `IDX_coupons_branches_gin`).
- Entities `CouponEntity` and `CouponRedemptionEntity` are registered in `tenant-entities.registry.ts:77-78`.

## 6. Same-DB Read-Only Guards
- `branches`: validates active branch UUID ownership (`404 COUPONS.BRANCH.NOT_FOUND` on foreign/missing ID) and resolves display names.
- `tenant_settings`: reads `business_timezone` (fallback `Asia/Kolkata`).
- Zero direct writes to sibling tables.

## 7. Multi-Currency Monetary & Discount Contract (Rule 109)
- Integer minor units (`discount_value_minor`, `min_order_amount_minor`, `max_discount_minor`, `coupon_redemptions.discount_minor`) paired with ISO-4217 uppercase 3-letter `currency`.
- `FLAT` coupons store positive minor units (`discountPercent = 0`); `PERCENT` coupons store integer `1..100` (`discountValueMinor = 0`).
- Mixed-currency KPI safety: `r_cur` selects primary currency (`MIN(currency)`) and sums ONLY matching unreversed rows while surfacing `hasMixedCurrencies: true`.

## 8. Concurrency & Atomicity (UnitOfWork)
All 4 mutations lock active coupon rows `FOR UPDATE` (`lockActiveById`) inside `UnitOfWorkService.execute()`, committing mutation + redacted `audit_logs` + `events_outbox` atomically. Expired coupons (`status = 'EXPIRED'` or `validUntilDate < today`) throw `409 COUPONS.COUPON.EXPIRED` on edit/toggle.

## 9. Idempotency Contract (Rule 103)
All 4 mutations enforce UUIDv4 `Idempotency-Key` via `IdempotencyService.executeOnce()` backed by `TENANT_DB.idempotency_keys` (`X-Cache: IDEMPOTENCY_HIT` on replay, `409` on payload mismatch). GET exempt.

## 10. Events & Outbox (Rule 50)
Registered in `EVENT_REGISTRY.ADMIN`: `BILLING.COUPON.CREATED`, `BILLING.COUPON.UPDATED`, `BILLING.COUPON.TOGGLED`, `BILLING.COUPON.DELETED`.

## 11. Caching & Invalidation (Rule 106)
Scoped version-stamp key `cache:admin-billing-coupons:{gymId}:ver`, SHA-256 `searchHash`, KPI key `kpis`, TTL `60s`, invalidated strictly inside `session.onAfterCommit(...)`.

## 12. Analytics Metric Provenance (Rule 118)
`revenueLostMinor` sums REAL unreversed `TENANT_DB.coupon_redemptions` rows (`reversed_at IS NULL`) — never fabricated `usedCount * averageDiscount` estimates.

## 13. Security & Sanitization
Parameterized SQL, `ILIKE` wildcard escaping (`\`, `%`, `_`) with `ESCAPE '\'`, allowlisted sort keys, HTML stripping via `sanitizePlainText`, `forbidNonWhitelisted` DTO validation, zero raw SQL/exception leaks.

## 14. Validation & Sorting
`class-validator` + `class-transformer` enforce civil calendar dates (rejecting Feb-30 rollover), `validFrom <= validUntil`, exclusive `["all"]` vs 1..50 unique branch UUIDs, `usageLimit >= usedCount`, ISO-4217 currency, enum `FLAT|PERCENT`, `ALL|ACTIVE|DISABLED|EXPIRED`, `ALL_TIME|TODAY|THIS_WEEK|THIS_MONTH|CUSTOM`, and bounded pagination (`page` `1..10000`, `limit` `1..100`).

## 15. Error Handling & Envelope
Standard `ApiResponse<T>` / `ApiError` with stable `COUPONS.*` codes. Editing never mutates `status` (never silently reactivates `DISABLED`).

## 16. Localization (EN / HI)
`coupons-management-locales/{en,hi}/admin-billing-coupons-management-{messages,errors}.json` — 1:1 parity verified by contract spec & `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_billing/billing_coupons_management`).
2. Entity/lifecycle: 1 aggregate lifecycle (`coupons` + child immutable ledger `coupon_redemptions`).
3. Prod `.ts` source files: `20` (within `5–20` target).
4. Standalone tests: 2 Jest specs, 8-state fixture catalog, DI harness, repeat-safe seed.
5. DI/sibling isolation: zero sibling imports; `5/7` core slots.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Mounted in `AdminBillingModule`; migration `1766481180000` (#50) in `tenant-runtime-migrations.registry.ts`; 7 SLA entries; 4 events in `EVENT_REGISTRY.ADMIN`.

## 19. Frontend Contract Parity & FCRs
Logged `FCR-029..FCR-032` (`/api/v1` prefix, `FLAT|PERCENT` / `ACTIVE|DISABLED|EXPIRED` / `ALL_TIME|TODAY|THIS_WEEK|THIS_MONTH|CUSTOM` casing, consume `currency` / `*Minor` / `hasMixedCurrencies` / nullable `usageLimit`, UUID mock IDs).

## 20. Test Coverage & Verification Evidence
Unit + contract specs, 8-state catalog, harness, repeat-safe seed, and disposable PostgreSQL proof (50 migrations, CHECKs, GIN/lookup indexes, `23505` dup code, `23514` negative thresholds & invalid branches, real `coupon_redemptions` unreversed vs reversed + mixed-currency guard, branch JSONB `?` lookup, A/B tenant isolation, soft-delete preserving `coupon_redemptions` FK, outbox/audit, PG idempotency replay/`409`).

## 21. Known Environment Caveats
Local Redis (`6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip remains host-deferred.

## 22. Version History
- `2026-12-29` — Combined Unit 3 audit & repair: fixed `updateCoupon()` `deletedAt: IsNull()` + 0-row `404` guard (`write.repository.ts`), normalized create/update idempotency fingerprints (`orchestrator.service.ts`), replaced raw HTTP statuses in `mock-scenarios.ts` & `service.spec.ts` with `HttpStatus.*`, and aligned paired FE Zod minor-unit `number` schemas + canonical `SCREAMING_SNAKE_CASE` wire enums (`FCR-029..FCR-032` closed on FE).
- `2026-12-23` — Unit 8 implemented, wired, and verified against disposable PostgreSQL (`50` tenant migrations).
