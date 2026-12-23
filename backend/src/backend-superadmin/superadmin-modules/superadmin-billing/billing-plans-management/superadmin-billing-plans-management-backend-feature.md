---
feature: superadmin-billing-plans-management
owner_role: superadmin
domain: superadmin-billing
database: MASTER_DB
status: implemented-verified-offline-and-pg19
api_prefix: /api/v1/superadmin/saas-billing/plans
core_dependency_slots: 6
---

# Superadmin Billing Plans Management — Backend Feature Contract

## 1. Purpose & Scope
Owns the SaaS pricing plan catalog (`platform_saas_plans`), upgrade requests ownership (`platform_saas_plan_upgrade_requests`), archive workflow, active-tenant-guarded deletion, and the read-only business-controls snapshot.

## 2. Owned Tables & Migrations
- `MASTER_DB.platform_saas_plans` (`1766477260000` + forward additive `1766478580000`: `BIGINT price_minor`, `price_annual_minor`, `setup_fee_minor`, `max_staff`, `db_limit_gb`, `binary_limit_gb`, `is_public`, `trial_days`, `version_number`, named checks & index)
- `MASTER_DB.platform_saas_plan_upgrade_requests` (`1766477260000`, unchanged)

## 3. Authorized Same-DB Read Contracts
- `platform_saas_subscriptions` (`COUNT(DISTINCT gym_id)` for `TRIAL`/`ACTIVE`/`PAST_DUE` — zero DDL duplication)

## 4. API Endpoint Inventory (`7` routes)
| Method | Path | Controller | Idempotency | SLA |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/superadmin/saas-billing/plans` | Query | No | `TIER_2_STANDARD_CRUD` (`200ms`) |
| `GET` | `/api/v1/superadmin/saas-billing/plans/business-controls` | Query (static) | No | `TIER_2_STANDARD_CRUD` (`200ms`) |
| `GET` | `/api/v1/superadmin/saas-billing/plans/:id` | Query | No | `TIER_2_STANDARD_CRUD` (`200ms`) |
| `POST` | `/api/v1/superadmin/saas-billing/plans` | Command | Required UUIDv4 | `TIER_2_STANDARD_CRUD` (`200ms`) |
| `PATCH` | `/api/v1/superadmin/saas-billing/plans/:id` | Command | Required UUIDv4 | `TIER_2_STANDARD_CRUD` (`200ms`) |
| `PATCH` | `/api/v1/superadmin/saas-billing/plans/:id/archive` | Command | Required UUIDv4 | `TIER_2_STANDARD_CRUD` (`200ms`) |
| `DELETE` | `/api/v1/superadmin/saas-billing/plans/:id` | Command | Required UUIDv4 | `TIER_2_STANDARD_CRUD` (`200ms`) |

## 5. Auth & RBAC
`@Roles(UserRole.SUPERADMIN)` with `JwtAuthGuard` + `RolesGuard`; missing actor returns `401 PLAN.AUTH.UNAUTHENTICATED`.

## 6. Wire Currency Unit Contract (Rule 122)
All monetary request and response fields (`priceMonthly`, `priceAnnual`, `setupFee`, `monthly`, `monthlyChange`) are strictly **integer minor units** (`BIGINT` in DB), verified safe integers.

## 7. Archive vs Soft-Delete Rule
- `PATCH /:id/archive`: sets `is_active = false`, keeps `deleted_at IS NULL` so active subscriptions remain intact.
- `DELETE /:id`: locks row `FOR UPDATE`, counts active/trial/past-due subscriptions; if `> 0`, throws `409 PLAN.DELETE.HAS_ACTIVE_TENANTS`.

## 8. Validation Rules
`GlobalValidationPipe` (`transform`, `whitelist`, `forbidNonWhitelisted`), `limit <= 100`, allowlisted `sortBy` (`name|priceMonthly|maxMembers`), `status` (`ALL|ACTIVE|ARCHIVED`), `features` array `1..50`, ISO-4217 uppercase currency.

## 9. Nullability & Optional Property Omission
Null `db_limit_gb` and `binary_limit_gb` are omitted on wire objects to match FE `SubscriptionPlanSchema`.

## 10. Business Controls Truthfulness
`addons` returns `[]` (no addons table exists yet). `migration` aggregates real `PENDING` upgrade requests with currency-safe subtraction; returns `'None'` / `0` when none exist.

## 11. Pagination & Bounds
`buildPaginationMeta(total, page, limit)` (`default limit=50`, `max=100`); `business-controls` capped at `100` plans.

## 12. Transactions & Locking
All writes run inside `UnitOfWorkService.execute()` with `SELECT ... FOR UPDATE` on update/archive/delete.

## 13. Idempotency Policy
All 4 write endpoints require RFC-4122 UUIDv4 `Idempotency-Key` (`X-Cache: IDEMPOTENCY_HIT` on replay, `409` on payload mismatch). GET routes never require keys.

## 14. Events & Audit Logging
`SUPERADMIN.PLAN.{CREATED,UPDATED,ARCHIVED,DELETED}` registered in `EVENT_REGISTRY` and persisted atomically with `audit_logs`.

## 15. Duplicate Name & Code Strategy
`code` generated cleanly (`slug_8hex`, `<=40` chars); active case-insensitive duplicate `name` returns `409 PLAN.NAME.DUPLICATE`.

## 16. RAG Markdown Output
`GET /plans?format=rag` uses local `mapPlansToRag()` escaping pipes/newlines.

## 17. Error Handling & Codes
`PLAN.{AUTH.UNAUTHENTICATED,RECORD.NOT_FOUND,NAME.DUPLICATE,DELETE.HAS_ACTIVE_TENANTS,PAYLOAD.INVALID,RECORD.CONFLICT}` using `ERROR_CATEGORIES.*`.

## 18. Security & Privacy
Parameterized SQL everywhere, allowlisted `ORDER BY`, `ILIKE` wildcards escaped, zero PII exposed.

## 19. Localization
`plans-management-locales/{en,hi}/superadmin-billing-plans-management.json` (`8/8` matching keys).

## 20. Module Isolation & File Count
Rule 0H prefix `plans-management-*`, zero `exports:`, zero barrels, zero sibling TS imports. `22` prod TS files (`20` runtime + `2` migrations) covering one coherent plan catalog lifecycle.

## 21. Verification & Harness
Standalone harness, 8-state mock catalog, unit + contract specs under `plans-management-tests/`. Live disposable PG 19 script verifies `30` migrations, `down/up`, filters/sort, duplicate `409`, `archive`, active-tenant delete guard `409`, soft-delete, idempotency, outbox/audit, and `business-controls`.

## 22. Known Deferred Runtime Checks
Redis live connectivity (`REDIS_ENABLED=false`), add-ons catalog table product decision, and live NestJS/Next.js HTTP + browser Playwright/Lighthouse runs are deferred to host runtime.
