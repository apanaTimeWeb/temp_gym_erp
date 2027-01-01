---
feature: "finance-payouts-management"
owner_role: "admin"
domain: "admin-finance"
api_version: "v1"
route_prefix: "/api/v1/admin/payouts"
db_target: "TENANT_DB"
owned_tables:
  - "payouts"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 16
external_dependency_slots_used: 3
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-29"
---

# Finance Payouts Management — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Owns the authoritative `TENANT_DB.payouts` schema plus 4 read-only HTTP endpoints for paginated branch payouts, payout detail, real per-branch monthly P&L statements, and per-currency KPI rollups. Zero HTTP mutations are defined by the FE contract.

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/payouts` | `QueryController.fetchPayouts` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |
| `GET` | `/api/v1/admin/payouts/pnl` | `QueryController.fetchPnL` | N/A (GET) | `TIER_3_COMPLEX_SYNC` (500ms) |
| `GET` | `/api/v1/admin/payouts/kpis` | `QueryController.fetchKpis` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |
| `GET` | `/api/v1/admin/payouts/:id` | `QueryController.fetchPayoutById` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |

Static routes `/pnl` and `/kpis` are declared before dynamic `/:id`.

## 3. Permissions and Role Rules
`@Roles(UserRole.ADMIN)` on `AdminFinancePayoutsManagementQueryController`; missing actor throws `401 PAYOUTS.AUTH.UNAUTHENTICATED`.

## 4. Multi-Tenancy & Database Isolation
`gymId` is sourced strictly from verified `TenantContextService.getGymId()`. Query `gymId` is accepted solely as a legacy FE branch UUID alias (`branchId ?? gymId`) and validated inside caller `gym_id` (`404` on foreign/deleted branch or payout).

## 5. Owned Schema & Migrations
- Base migration (unchanged): `1766479080000-AdminFinancePayouts-CreatePayoutsTable.ts`.
- Forward additive migration: `1766481540000-AdminFinancePayouts-AddPayoutSettlementMetadata.ts` (adds `period_month`, `gross_revenue_minor`, `staff_payroll_minor`, `operational_expenses_minor`, `platform_fee_minor`, `net_profit_minor`, `approved_by_user_id`, `approved_at`, `rejection_reason`, `CHK_payouts_currency_iso`, `CHK_payouts_month_fmt`, `CHK_payouts_components_nn`, `UQ_payouts_ref_active`, `IDX_payouts_gym_branch_month`, `IDX_payouts_gym_status_month`, `IDX_payouts_gym_approved_by`).
- `PayoutEntity` is registered in `backend/src/database/tenant-entities.registry.ts:86`.

## 6. Same-DB Read-Only Joins
- `ReadRepository` joins `branches` strictly inside `gym_id`.
- `PnlReadRepository` executes one CTE combining `tenant_settings.business_timezone`, settled `payments`, `payrolls`, and `APPROVED` `expenses` grouped by `(branch_id, month, currency)`. Zero sibling writes, zero N+1 queries.

## 7. Multi-Currency Monetary & BIGINT Contract (Rule 109)
P&L snapshot columns on `payouts` are `BIGINT` (`net_profit_minor` allows signed negative loss months; component inputs enforce `>= 0`). KPIs group by `currency` and return `hasMixedCurrencies`.

## 8. Concurrency & Business Integrity
Read-only surface; DB enforces `CHK_payouts_amt_pos`, `CHK_payouts_components_nn`, `CHK_payouts_currency_iso`, `CHK_payouts_month_fmt`, and `UQ_payouts_ref_active`.

## 9. Idempotency Contract (Rule 103)
Not applicable (`—`): all 4 owned endpoints are read-only GET queries.

## 10. Events & Outbox (Rule 50)
Read-only query surface; payout mutation events belong to future write-owner commands.

## 11. Caching & Invalidation (Rule 106)
Scoped cache keys `cache:admin-finance-payouts:{gymId}:{list|pnl|kpis}:*`, TTL `45s`.

## 12. Real P&L Formula & Provenance (Rule 118)
- `revenue` / `tax`: `SUM(payments.amount_minor)` / `SUM(payments.gst_amount_minor)` for `status IN ('PAID','COMPLETED','SETTLED')`, bucketed using `tenant_settings.business_timezone` (default `'Asia/Kolkata'`).
- `staffCost`: `SUM(payrolls.total_minor)` by `period_month`.
- `rentUtilities`: `APPROVED` `expenses` in `RENT`/`UTILITIES`; `marketing`: `MARKETING`; `miscExpenses`: all other `APPROVED` categories.
- `cogs = 0` explicitly (no COGS table exists in `TENANT_DB` — zero invented percentages).
- `grossProfit = revenue - cogs`; `ebitda = grossProfit - staffCost - rentUtilities - marketing - miscExpenses`; `netProfit = ebitda - tax` (exact `BigInt`).

## 13. Security & Sanitization
Parameterized SQL, allowlisted SQL & P&L sort columns, `statement_timeout` enforced & reset, zero raw SQL/exception leaks.

## 14. Validation & Sorting
`class-validator` + `class-transformer` validate `page`, `limit`, `month` (`YYYY-MM`, rejects `0000-13`), `branchId`/`gymId` UUID, `status`, `sortKey`, `sortDir`, and `format`.

## 15. Error Handling & Envelope
Standard `ApiResponse<T>` / `ApiError` with stable `PAYOUTS.*` codes.

## 16. Localization (EN / HI)
`payouts-management-locales/{en,hi}/admin-finance-payouts-management-{messages,errors}.json` — 1:1 parity verified by contract spec and `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_finance/finance_payouts_management`).
2. Entity/lifecycle: 1 aggregate (`payouts`).
3. Prod `.ts` source files: `16` (within `5–20` target; Rule 7 split into `read` & `pnl-read` repos).
4. Standalone tests: 2 Jest specs, 8-state fixture catalog, DI harness, repeat-safe seed helper.
5. DI/sibling isolation: zero sibling imports; `3/7` core slots.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Mounted in `AdminFinanceModule` inside `BackendAdminModule`; migration `1766481540000` (#56) in `tenant-runtime-migrations.registry.ts`; 4 SLA entries in `endpoint-sla.registry.ts`.

## 19. Frontend Contract Parity & FCRs
Logged `FCR-053..FCR-056` (`/api/v1` prefix, `SCREAMING_SNAKE_CASE` `payoutStatus` enum, rename branch filter `gymId` -> `branchId` + allow signed `netProfit` & consume `currency`/`*Minor`/`hasMixedCurrencies`, replace non-UUID mock IDs `g1..g4` + hardcoded month dropdown).

## 20. Test Coverage & Verification Evidence
Unit + contract specs (`2/2` suites, `8/8` tests passed), 8-state catalog, DI harness, repeat-safe seed helper, and disposable PostgreSQL proof (`56` tenant migrations, `payouts` = `21` columns / `4` CHECK constraints / `5` indexes incl. `UQ_payouts_ref_active`, `DUP_REF_23505=true`, `BAD_CUR_23514=true`, `BAD_MONTH_23514=true`, `BAD_COMP_23514=true`, `TOTAL_A=2`, `KPI_CURRENCIES=2`, `DETAIL_B_FOR_A=true`, IST tenant-TZ P&L rollup `2026-11-30T20:00Z -> 2026-12` with `revenue_minor="590000"`, `tax_minor="90000"`, `staff_cost_minor="200000"`, `rent_utilities_minor="100000"`, `marketing_minor="25000"`, `misc_expenses_minor="15000"`, `PNL_B_REV=100000`, `CLEANED_DISPOSABLE_DBS=true`). Zero Selenium / backend E2E / HTTP API testing per user rule.

## 21. Known Environment Caveats
Local Redis (`6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip host-deferred.

## 22. Version History
- `2026-12-24` — Unit 14 implemented, wired, and verified against disposable PostgreSQL (`56` tenant migrations).
- `2026-12-29` — Unit 18 combined parity pass: replaced raw HTTP status literals in `admin-finance-payouts-management-mock-scenarios.ts` with `HttpStatus.*`, added `class-validator` DTO bounds/enum test in `admin-finance-payouts-management.service.spec.ts`, and re-verified `payouts` schema/CHECKs/UNIQUE/KPIs/cross-tenant isolation on `smart_gym_tenant_audit_disposable`.
