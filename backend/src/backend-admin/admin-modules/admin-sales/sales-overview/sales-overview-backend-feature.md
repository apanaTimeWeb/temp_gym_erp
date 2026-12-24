---
feature: "sales-overview"
owner_role: "admin"
domain: "admin-sales"
api_version: "v1"
route_prefix: "/api/v1/admin/sales"
db_target: "TENANT_DB"
owned_tables:
  - "referral_sources"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 16
external_dependency_slots_used: 3
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-24"
---

# Sales Overview — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Owns `TENANT_DB.referral_sources` catalog table and strictly two read-only analytics endpoints: `GET /api/v1/admin/sales/overview` and `GET /api/v1/admin/sales/referral-sources`. Zero mutations, zero sibling coupling, and zero duplicate summary/store endpoints (`summary`/`storeSummary` remain owned by their respective submodules).

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/sales/overview` | `QueryController.fetchOverview` | Not required (GET) | `TIER_3_COMPLEX_SYNC` (500ms) |
| `GET` | `/api/v1/admin/sales/referral-sources` | `QueryController.fetchReferralSources` | Not required (GET) | `TIER_3_COMPLEX_SYNC` (500ms) |

## 3. Permissions and Role Rules
`@Roles(UserRole.ADMIN)` on `QueryController`; missing actor throws `401 SALES_OVERVIEW.AUTH.UNAUTHENTICATED`.

## 4. Multi-Tenancy & Database Isolation
`gymId` comes strictly from verified `TenantContextService.getGymId()`. Optional `branchId` (when not `ALL`) validates RFC UUID (`400`) and verifies active ownership inside caller `gym_id` (`404 SALES_OVERVIEW.BRANCH.NOT_FOUND` on foreign/deleted branch).

## 5. Owned Schema & Migrations
- Base migration (unchanged): `1766479320000-AdminSalesOverview-CreateReferralSourcesTable.ts` (`UQ_referral_sources_code_active`).
- Forward additive migration: `1766481780000-AdminSalesOverview-AddReferralSourceConstraintsAndIndexes.ts` (`description(250)`, `sort_order`, `CHK_ref_sources_code_fmt`, `CHK_ref_sources_sort_nn`, `IDX_ref_sources_gym_active`).
- `ReferralSourceEntity` registered in `backend/src/database/tenant-entities.registry.ts:90`.

## 6. Same-DB Read-Only Joins
Read-only joins across `payments`, `members`, `branches`, and `tenant_settings` strictly scoped by `gym_id` (+ optional `branch_id`) and `deleted_at IS NULL`. Zero writes to sibling tables.

## 7. Multi-Currency Monetary Contract (Rule 109)
Settled payments (`PAID | COMPLETED | SETTLED`) aggregate via PostgreSQL `BIGINT::text`. `overview` selects one active ISO-4217 currency for `monthlyRevenue` and exposes `hasMixedCurrencies` + `currencyTotals`. `referral-sources` groups strictly by `(source_code, currency)` preventing mixed-currency sums.

## 8. Concurrency & Atomicity
Strictly read-only GET queries (`statement_timeout` enforced & reset per QueryRunner). Zero mutations or locks.

## 9. Idempotency Contract (Rule 103)
Read-only GET endpoints; Rule 103 excludes GET from `Idempotency-Key`.

## 10. Events & Transactional Outbox (Rule 50)
`emittedEvents: []`, `consumedEvents: []` (read-only analytics submodule).

## 11. Caching & Invalidation (Rule 106)
Redis cache keys include `gymId`, version key `ver`, `branchId`, `range`, `startDate`, `endDate`, and `currency` (60s TTL).

## 12. Timezone & Reporting Boundaries (Rule 118)
Reads `tenant_settings.business_timezone` (validated via `Intl.DateTimeFormat`, fallback `'Asia/Kolkata'`), filters settled payment revenue using `COALESCE(paid_at, created_at) AT TIME ZONE $tz`, and counts real `members` using `COALESCE(joined_date, (created_at AT TIME ZONE $tz)::date)`. Supports all 8 presets including `CUSTOM` (max `366` days; daily `<=92` days, monthly `>92` days).

## 13. Security & Sanitization
Aggregates only (zero PII fields returned). Strictly parameterized SQL, allowlisted bucket granularity SQL expressions, `statement_timeout` enforcement, safe error mapping without raw SQL leaks.

## 14. Validation
`class-validator` + `class-transformer` validate `branchId`, `range` (canonical `SCREAMING_SNAKE_CASE` enum), `startDate`, `endDate`, and `currency`.

## 15. Error Handling & Envelope
Standard `ApiResponse<T>` / `ApiError` with stable `SALES_OVERVIEW.*` codes (`400`/`401`/`404`/`500`) plus `?format=rag` Markdown projections (Rule 117).

## 16. Localization (EN / HI)
`overview-locales/{en,hi}/admin-sales-overview-{messages,errors}.json` — 1:1 parity verified by contract spec and `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_sales/sales_overview`).
2. Entity/lifecycle: 1 owned catalog table (`referral_sources`) + 2 read-only analytics endpoints.
3. Prod `.ts` source files: `16` (within `5–20` target; Rule 7 split into `read` & `referral` repos).
4. Standalone tests: 2 Jest specs, 8-state catalog, DI harness, repeat-safe seed helper.
5. DI/sibling isolation: zero sibling imports; `3/7` core slots.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Created `AdminSalesModule` aggregator and mounted it in `BackendAdminModule`; migration `1766481780000` (#60) in `tenant-runtime-migrations.registry.ts`; 2 SLA entries in `endpoint-sla.registry.ts`.

## 19. Frontend Contract Parity & FCRs
Logged `FCR-069..FCR-072` (`/api/v1` prefix, `SCREAMING_SNAKE_CASE` `range`, Rule 109 `currency`/`*Minor`/`hasMixedCurrencies` + `CUSTOM` enabled, non-UUID branch IDs + stale doc alias note).

## 20. Test Coverage & Verification Evidence
Unit + contract specs (`2/2` suites, `6/6` tests passed), 8-state catalog, DI harness, repeat-safe seed, `type-check=0`, scoped `eslint=0`, `build=0`, `test:sql-parity=0` (`97` migrations / `101` entity files / `97` tables), `test:encoding=0` (`2060` files), `locales:merge=0` (`94` EN + `94` HI), and disposable PostgreSQL proof (`TENANT_MIGRATIONS_RUN=60`, `RS_COLS=11`, `RS_CHECKS=["CHK_ref_sources_code_fmt","CHK_ref_sources_sort_nn"]`, `RS_IDXS=["IDX_ref_sources_gym_active","PK_referral_sources","UQ_referral_sources_code_active"]`, `BAD_CODE_23514=true`, `BAD_SORT_23514=true`, `DUP_CODE_23505=true`, `BR_A=true`, `BR_B_FOR_A=true`, `TZ=Asia/Kolkata`, `CUR_TOTALS=2`, `CATALOG=1`, `MERGED=[{"date":"2026-10-01","revenue":400000,"newMembers":1,"revenueMinor":"400000","currency":"INR"},{"date":"2026-10-02","revenue":0,"newMembers":1,"revenueMinor":"0","currency":"INR"}]`, `REFS=[{"source":"Instagram Ads","source_code":"INSTAGRAM","currency":"INR","revenue_minor":"400000","transaction_count":1},{"source":"Direct / Unattributed","source_code":"DIRECT_UNATTRIBUTED","currency":"USD","revenue_minor":"5000","transaction_count":1}]`, `PG_VERIFY_SALES_OVERVIEW_OK=true`, `CLEANED_DISPOSABLE_DBS=true`). Zero Selenium / backend E2E / HTTP API testing per user rule.

## 21. Known Environment Caveats
Local Redis (`6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip host-deferred.

## 22. Version History
- `2026-12-24` — Unit 18 implemented, `AdminSalesModule` wired into `BackendAdminModule`, and verified against disposable PostgreSQL (`60` tenant migrations).
