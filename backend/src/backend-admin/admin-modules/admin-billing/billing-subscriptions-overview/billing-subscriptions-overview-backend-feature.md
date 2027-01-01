---
feature: "billing-subscriptions-overview"
owner_role: "admin"
domain: "admin-billing"
api_version: "v1"
route_prefix: "/api/v1/admin/subscriptions"
db_target: "MASTER_DB + TENANT_DB (read-only branch count)"
owned_tables: []
read_only_tables:
  - "MASTER_DB.platform_saas_plans"
  - "MASTER_DB.platform_saas_invoices"
  - "TENANT_DB.branches"
workflow_write_tables:
  - "MASTER_DB.platform_saas_subscriptions (auto_renew toggle only)"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 14
external_dependency_slots_used: 6
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-29"
---

# Billing Subscriptions Overview — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Serves active SaaS subscription details (`GET /fetchSubscription`), real subscription KPIs (`GET /fetchKPIs`), and atomic `auto_renew` toggle (`POST /toggleAutoRenew`). Excludes pre-split sibling subscription endpoints.

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/subscriptions/fetchSubscription` | `QueryController.fetchSubscription` | Not required | `TIER_2_STANDARD_CRUD` |
| `GET` | `/api/v1/admin/subscriptions/fetchKPIs` | `QueryController.fetchKPIs` | Not required | `TIER_2_STANDARD_CRUD` |
| `POST` | `/api/v1/admin/subscriptions/toggleAutoRenew` | `CommandController.toggleAutoRenew` | Required (`Idempotency-Key`, UUIDv4) | `TIER_2_STANDARD_CRUD` |

## 3. Permissions and Role Rules
`@Roles(UserRole.ADMIN)` on both controllers; missing actor throws `401 SUB_OVERVIEW.AUTH.UNAUTHENTICATED`.

## 4. Multi-Tenancy & Database Isolation
Routes subscription/invoice queries strictly to `MASTER_DB` (`MasterDataSourceProvider`) and active branch count strictly to `TENANT_DB` (`TenantDataSourceManagerService`), both predicated on verified JWT `gym_id`.

## 5. Owned Schema & Migrations
Zero duplicate DDL/entities owned. Reads `platform_saas_{subscriptions,plans,invoices}` and `TENANT_DB.branches`.

## 6. Same-DB Read-Only Joins & Workflow Writes
`INNER JOIN platform_saas_plans` inside `MASTER_DB`; atomic `auto_renew` update inside `MASTER_DB.platform_saas_subscriptions`.

## 7. Monetary Scope (Rule 109)
Exposes exact `BIGINT` minor-unit strings (`monthlyPriceMinor`, `annualPriceMinor`, `monthlySpendMinor`, `nextBillingAmountMinor`, `savedWithAnnualMinor`), integer minor fields, and ISO-4217 `currency`. Zero monetary floats.

## 8. Concurrency & Atomicity
`UnitOfWorkService.execute` locks the caller's active subscription row (`FOR UPDATE`), flips `auto_renew`, inserts `BILLING.SUBSCRIPTION.AUTO_RENEW_TOGGLED` outbox + `audit_logs`, and bumps Redis cache version `onAfterCommit`.

## 9. Idempotency Contract (Rule 103)
`@Idempotent()` + `IdempotencyService.executeOnce` on `POST /toggleAutoRenew` returning `X-Cache: IDEMPOTENCY_HIT` on replay.

## 10. Events & Transactional Outbox (Rule 50)
- Emitted: `BILLING.SUBSCRIPTION.AUTO_RENEW_TOGGLED`.

## 11. Caching & Invalidation (Rule 106)
Tenant-versioned Redis cache keys (`admin_sub_overview:{gymId}:{ver}:sub|kpis`, 45s TTL). Version bumped `onAfterCommit`.

## 12. Timestamp Semantics (Rule 118)
UTC `timestamptz` (`starts_at`, `expires_at`) serialized as ISO-8601; `daysUntilRenewal` clamped `>= 0`.

## 13. Security & PII Rules (Rule 35)
Parameterized SQL, `statement_timeout` enforced & reset, zero raw SQL leaks.

## 14. Validation
`class-validator` validates optional `format (json|rag)`.

## 15. Error Handling & Envelope
Standard `ApiResponse<T>` / `ApiError` with stable `SUB_OVERVIEW.*` codes (`401`/`404`/`500`) plus `?format=rag` Markdown projections.

## 16. Localization (EN / HI)
`subscriptions-overview-locales/{en,hi}/admin-billing-subscriptions-overview-{messages,errors}.json` — 1:1 parity verified by contract spec and `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_billing/billing_subscriptions_overview`).
2. Entity/lifecycle: SaaS subscription overview & auto-renew toggle (`3` routes).
3. Prod `.ts` source files: `14` (within `5–20` target; Rule 7 split into `read` & `write` repos).
4. Standalone tests: 2 Jest specs, 8-state catalog, 6-slot DI harness, repeat-safe seed helper.
5. DI/sibling isolation: zero sibling imports; `6/7` core slots.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Mounted in `AdminBillingModule` -> `BackendAdminModule`; 3 SLA entries in `endpoint-sla.registry.ts`; `BILLING.SUBSCRIPTION.AUTO_RENEW_TOGGLED` in `event-registry.constants.ts`.

## 19. Frontend Contract Parity & FCRs
Logged `FCR-105..108` (`/api/v1` prefix, canonical uppercase enums, minor units + ISO-4217 `currency`, remove pre-split sibling routes from leaf).

## 20. Test Coverage & Verification Evidence
Unit + contract specs (`2/2` suites, `6/6` tests passed), 8-state catalog, 6-slot DI harness, repeat-safe seed, `type-check=0`, scoped `eslint=0`, `build=0`, `test:sql-parity=0` (`102` migrations / `101` entity files / `97` tables), `test:encoding=0` (`2328` UTF-8 files), `locales:merge=0` (`112` EN + `112` HI), and dual disposable PostgreSQL proof (`MASTER_MIGRATIONS_RUN=38`, `TENANT_MIGRATIONS_RUN=65`, `BEFORE_RENEW=true`, `AFTER_RENEW=false`, `INV=2`, `BR=2`, `OUTBOX=1`, `AUDIT=1`, `PG_VERIFY_SUB_OVERVIEW_OK=true`, `CLEANED_DISPOSABLE_DBS=true`). Zero Selenium / backend E2E / HTTP API testing per user rule.

## 21. Known Environment Caveats
Local Redis (`6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip host-deferred.

## 22. Version History
- `2026-12-29` — Unit 8 combined FE+BE audit & repair: replaced raw HTTP status literals with `HttpStatus.*` in `query.controller.ts` and `mock-scenarios.ts`; re-verified dual disposable PG 19 (`smart_gym_master_audit_disposable` + `smart_gym_tenant_audit_disposable`) inside `BEGIN ... ROLLBACK` (`currency="INR"`, `priceMinor="499900"`, `invoiceCount=1`, `beforeAutoRenew=true`, `afterAutoRenew=false`, `tenantBranchCount=1`).
- `2026-12-24` — Unit 27 implemented and verified against dual disposable PostgreSQL (`38` master + `65` tenant migrations).
