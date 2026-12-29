---
feature: "billing-plans-catalog"
owner_role: "admin"
domain: "admin-billing"
api_version: "v1"
route_prefix: "/api/v1/admin/plans"
db_target: "TENANT_DB"
owned_tables:
  - "membership_plans"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 19
external_dependency_slots_used: 5
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-29"
---

# Billing Plans Catalog — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Manages gym-level membership plan catalog CRUD with multi-duration pricing tiers in integer minor units, ISO-4217 currency identity, integer basis-point tax rates, freeze/PT settings, and active-subscription delete protection.

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/plans/fetchAllPlans` | `QueryController.fetchAllPlans` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |
| `GET` | `/api/v1/admin/plans/:id` | `QueryController.fetchPlanById` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |
| `POST` | `/api/v1/admin/plans/createPlan` | `CommandController.createPlan` | UUIDv4 Key | `TIER_2_STANDARD_CRUD` (200ms) |
| `POST` | `/api/v1/admin/plans/updatePlan` | `CommandController.updatePlan` | UUIDv4 Key | `TIER_2_STANDARD_CRUD` (200ms) |
| `DELETE` | `/api/v1/admin/plans/deletePlan` | `CommandController.deletePlan` | UUIDv4 Key | `TIER_2_STANDARD_CRUD` (200ms) |

## 3. Permissions and Role Rules
`@Roles(UserRole.ADMIN)` on both controllers; missing actor context throws `401 PLANS.AUTH.UNAUTHENTICATED`.

## 4. Multi-Tenancy & Database Isolation
`gymId` comes strictly from verified `TenantContextService.getGymId()`. Client `gymId` is never accepted or exposed.

## 5. Owned Schema & Migrations
- Base migration (unchanged): `1766478660000-AdminBillingPlans-CreateMembershipPlansTable.ts`.
- Forward additive migration: `1766481120000-AdminBillingPlans-AddTierPricingColumns.ts` (`mem_plans_tier_enum`, 11 typed columns, 5 CHECK constraints, `IDX_mem_plans_gym_active_tier`).
- Entity `MembershipPlanEntity` registered in `tenant-entities.registry.ts:76`.

## 6. Same-DB Read-Only Guards
`countBlockingSubscriptions` reads `TENANT_DB.member_subscriptions` strictly within `gym_id` (`status IN ('ACTIVE','PENDING','FROZEN')`) -> `409 PLANS.PLAN.IN_USE` before soft-delete. Zero writes to sibling tables.

## 7. Multi-Currency Monetary & Tax Contract (Rule 109)
- All monetary columns/fields store integer minor units (`price_1_month_minor`, `price_3_month_minor`, `price_6_month_minor`, `price_12_month_minor`, `price_custom_minor`, `joining_fee_minor`, `price_minor`) paired with ISO-4217 uppercase 3-letter `currency` (closes backend half of `ISSUE-038`).
- Tax stored as integer basis points `tax_rate_bps` (`0..10000`, e.g. `18%` = `1800 bps`). Zero floating-point storage.
- All 4 duration prices are required on `createPlan` — zero invented default prices.

## 8. Concurrency & Atomicity (UnitOfWork)
Mutations lock rows `FOR UPDATE` (`lockActiveById`) inside `UnitOfWorkService.execute()`, committing plan write + redacted `audit_logs` + `events_outbox` atomically.

## 9. Idempotency Contract (Rule 103)
All 3 mutations enforce UUIDv4 `Idempotency-Key` via `IdempotencyService.executeOnce()` backed by `TENANT_DB.idempotency_keys` (`X-Cache: IDEMPOTENCY_HIT` on replay, `409` on payload mismatch). GET exempt.

## 10. Events & Outbox (Rule 50)
Registered in `EVENT_REGISTRY.ADMIN`: `BILLING.PLAN.CREATED`, `BILLING.PLAN.UPDATED`, `BILLING.PLAN.DELETED`.

## 11. Caching & Invalidation (Rule 106)
Scoped version-stamp key `cache:admin-billing-plans:{gymId}:ver`, SHA-256 `searchHash`, TTL `60s`, invalidated strictly inside `session.onAfterCommit(...)`.

## 12. Analytics Metric Provenance (Rule 118)
Operational catalog table only; soft-delete preserves historical `member_subscriptions` foreign-key references.

## 13. Security & Sanitization
Parameterized SQL, allowlisted sort keys, HTML stripping via `sanitizePlainText`, `forbidNonWhitelisted` DTO validation, zero raw SQL/exception leaks.

## 14. Validation & Sorting
`class-validator` + `class-transformer` enforce UUIDs, enum `BRONZE|SILVER|GOLD`, ISO-4217 regex, non-negative safe integers, `taxRate` `0..100` / `taxRateBps` `0..10000`, `features` array bounds (`1..30`), and bounded pagination (`page` `1..10000`, `limit` `1..100`).

## 15. Error Handling & Envelope
Standard `ApiResponse<T>` / `ApiError` with stable `PLANS.*` codes.

## 16. Localization (EN / HI)
`plans-catalog-locales/{en,hi}/admin-billing-plans-catalog-{messages,errors}.json` — 1:1 parity verified by contract spec & `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_billing/billing_plans_catalog`).
2. Entity/lifecycle: 1 owned table (`TENANT_DB.membership_plans`).
3. Prod `.ts` source files: `19` (within `5–20` target).
4. Standalone tests: 2 Jest specs, 8-state fixture catalog, DI harness, repeat-safe seed.
5. DI/sibling isolation: zero sibling imports; `5/7` core slots.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Mounted in new `AdminBillingModule` inside `BackendAdminModule`; migration `1766481120000` (#49) in `tenant-runtime-migrations.registry.ts`; 5 SLA entries; 3 events in `EVENT_REGISTRY.ADMIN`.

## 19. Frontend Contract Parity & FCRs
Logged `FCR-025..FCR-028` (`/api/v1` prefix, `BRONZE|SILVER|GOLD` enum casing, consume `currency` + `*Minor` + `taxRateBps` closing `ISSUE-038`, UUID mock IDs).

## 20. Test Coverage & Verification Evidence
Unit + contract specs, 8-state catalog, harness, repeat-safe seed, and disposable PostgreSQL proof (49 migrations, CHECKs, `23505` dup code, `409` active-sub delete block, outbox/audit, PG idempotency replay/`409`).

## 21. Known Environment Caveats
Local Redis (`6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip remains host-deferred.

## 22. Version History
- `2026-12-29` — Combined Unit 4 audit & repair: fixed `updatePlan()` `deletedAt: IsNull()` + 0-row `404` guard (`write.repository.ts`), `ILIKE` wildcard escaping (`read.repository.ts`), normalized create/update idempotency fingerprints (`orchestrator.service.ts`), `HttpStatus.*` in `mock-scenarios.ts` & `service.spec.ts`, and aligned paired FE Zod integer `*Minor` fields + canonical `BRONZE|SILVER|GOLD`/`ALL` wire enums + card `currency` propagation (`FCR-025..FCR-028` closed on FE).
- `2026-12-23` — Unit 7 implemented, wired, and verified against disposable PostgreSQL (`49` tenant migrations).
