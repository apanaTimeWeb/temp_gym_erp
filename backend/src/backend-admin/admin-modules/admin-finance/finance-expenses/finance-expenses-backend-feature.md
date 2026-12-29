---
feature: "finance-expenses"
owner_role: "admin"
domain: "admin-finance"
api_version: "v1"
route_prefix: "/api/v1/admin/finance/expenses"
db_target: "TENANT_DB"
owned_tables:
  - "expenses"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 15
external_dependency_slots_used: 3
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-29"
---

# Finance Expenses — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Owns the authoritative `TENANT_DB.expenses` table plus read-only HTTP query endpoints for paginated gym expenses and exact BIGINT per-currency totals (separating `APPROVED`-only P&L expense totals per Rule 118). Sibling `GET /api/v1/admin/finance/summary` belongs strictly to `admin-finance/finance-summary`, and `/api/v1/admin/finance/payments*` belongs strictly to `admin-finance/finance-payments`.

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/finance/expenses/fetchExpenses` | `QueryController.fetchExpenses` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |
| `GET` | `/api/v1/admin/finance/expenses` | `QueryController.fetchExpensesRoot` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |

## 3. Permissions and Role Rules
`@Roles(UserRole.ADMIN)` on `AdminFinanceExpensesQueryController`; missing actor throws `401 EXPENSES.AUTH.UNAUTHENTICATED`.

## 4. Multi-Tenancy & Database Isolation
`gymId` is sourced exclusively from verified `TenantContextService.getGymId()`. Optional non-`"ALL"` `branchId` is validated as an active branch inside caller `gym_id` (`404` on foreign or deleted IDs).

## 5. Owned Schema & Migrations
- Base migration (unchanged): `1766479020000-AdminFinanceExpenses-CreateExpensesTable.ts` (creates `expenses`, `expenses_status_enum`, `PK_expenses`, `CHK_expenses_amt_nn`, `FK_expenses_branches_br_id`, `IDX_expenses_branch_stat_date`).
- Forward additive migration: `1766481480000-AdminFinanceExpenses-AddExpenseMetadataAndConstraints.ts` (adds `notes`, `vendor`, `bill_number`, `receipt_url`, `payment_mode`, `tax_amount_minor`, `recorded_by_user_id`, `recorded_by_name`, `CHK_expenses_currency_iso`, `CHK_expenses_tax_nn`, `CHK_expenses_pay_mode`, `CHK_expenses_receipt_safe`, `UQ_expenses_bill_active`, `IDX_expenses_gym_cat_date`, `IDX_expenses_gym_status_date`, `IDX_expenses_gym_rec_by`).
- `ExpenseEntity` is registered in `backend/src/database/tenant-entities.registry.ts:85`.

## 6. Same-DB Read-Only Joins
`AdminFinanceExpensesReadRepository` performs a single `LEFT JOIN "branches"` scoped to `e."gym_id"` and `deleted_at IS NULL` to return `branchName` with zero N+1 queries and zero sibling writes.

## 7. Multi-Currency Monetary & BIGINT Contract (Rule 109)
- `amount_minor` and `tax_amount_minor` are non-negative integers paired with ISO-4217 uppercase 3-letter `currency` (CHECK enforced).
- SQL aggregates use `COALESCE(SUM(...), 0)::bigint::text` grouped by `currency`. `computeExpenseTotals()` never sums mixed currencies together and sets `hasMixedCurrencies: true` when >1 currency exists in the filtered slice.

## 8. Concurrency & Business Integrity (Rule 118)
Read-only query surface; DB enforces `UQ_expenses_bill_active` (partial unique active bill number per gym), `CHK_expenses_amt_nn`, `CHK_expenses_tax_nn`, `CHK_expenses_pay_mode`, and `CHK_expenses_receipt_safe`.

## 9. Idempotency Contract (Rule 103)
Not applicable (`—`): both owned endpoints are read-only GET queries (exempt from `Idempotency-Key`).

## 10. Events & Outbox (Rule 50)
Read-only query surface; domain events belong to future approved expense write-owner commands.

## 11. Caching & Invalidation (Rule 106)
Scoped cache keys `cache:admin-finance-expenses:{gymId}:list:{page}:{limit}:{branchId}:{category}:{status}:{sortKey}:{sortDir}:{sha256(search)}`, TTL `45s`.

## 12. Categories, Payment Modes & `APPROVED`-Only P&L Totals (Rule 118)
- `ExpenseCategoryFilter`: `ALL | RENT | SALARIES | UTILITIES | EQUIPMENT | MARKETING | MAINTENANCE | SUPPLIES | OTHER` (matched case-insensitively via `UPPER(e."category")` for legacy rows; emitted uppercase).
- `ExpensePaymentMode`: `CASH | UPI | CARD | BANK_TRANSFER | CHEQUE | ONLINE_GATEWAY`.
- `approvedTotalAmountMinor` strictly sums `status = 'APPROVED'` rows; `totalAmountMinor` sums all filtered rows (both BIGINT strings scoped to `currency`).

## 13. Security & Sanitization (Rule 17 & Rule 35)
`sanitizeExpenseReceiptUrl()` allows strictly `http:`/`https:` URLs (blocking `javascript:`/`data:` XSS) backed by DB `CHK_expenses_receipt_safe`. `ILIKE` search escapes `\`, `%`, `_` (`ESCAPE '\'`). `statement_timeout` is enforced and reset in `finally`. Raw SQL/DB errors never leak.

## 14. Validation & Sorting (Rule 94)
`class-validator` + `class-transformer` validate `page`, `limit`, `branchId`, `category`, `status`, `search`, `sortKey` (allowlisted via `EXPENSE_SORT_COLUMN_MAP`), `sortDir`, and `format`. Non-`"ALL"` `branchId` enforces RFC UUID (`400 EXPENSES.ID.INVALID`).

## 15. Error Handling & Envelope
Standard `ApiResponse<T>` / `ApiError` with stable `EXPENSES.*` codes (`UNAUTHENTICATED`, `INVALID_ID`, `BRANCH_NOT_FOUND`, `QUERY_FAILED`).

## 16. Localization (EN / HI)
`expenses-locales/{en,hi}/admin-finance-expenses-{messages,errors}.json` — 1:1 parity verified by contract spec and `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_finance/finance_expenses`).
2. Entity/lifecycle: 1 aggregate (`expenses`).
3. Prod `.ts` source files: `15` (within `5–20` target).
4. Standalone tests: 2 Jest specs, 8-state fixture catalog, DI harness, repeat-safe seed helper.
5. DI/sibling isolation: zero sibling imports; `3/7` core slots.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Mounted in `AdminFinanceModule` inside `BackendAdminModule`; migration `1766481480000` (#55) in `tenant-runtime-migrations.registry.ts`; 2 SLA entries in `endpoint-sla.registry.ts`.

## 19. Frontend Contract Parity & FCRs
Logged `FCR-049..FCR-052` (fix legacy `/admin/finance/payments/fetchExpenses` -> `/api/v1/admin/finance/expenses/fetchExpenses` + `/api/v1` prefix, `SCREAMING_SNAKE_CASE` `category`/`status`/`paymentMode`, consume `currency`/`*Minor`/`approvedTotalAmountMinor`/`hasMixedCurrencies`/nullable `recordedBy` & `approvedBy`, replace non-UUID mock IDs `e1`/`b1` + keep `/admin/finance/summary` in `finance-summary`).

## 20. Test Coverage & Verification Evidence
Unit + contract specs (`2/2` suites, `9/9` tests passed), 8-state catalog, DI harness, repeat-safe seed helper, and disposable PostgreSQL proof (`55` tenant migrations, `expenses` = `21` columns / `5` CHECK constraints / `6` indexes incl. `UQ_expenses_bill_active`, `DUP_BILL_23505=true`, `BAD_CUR_23514=true`, `BAD_TAX_23514=true`, `BAD_MODE_23514=true`, `BAD_RECEIPT_23514=true`, `INR_TOTAL=10600000`, `INR_APPROVED=8500000`, `USD_TOTAL=5000`, `BRANCH_NAME=Main`, `ESC_SEARCH=1`, `TOTAL_A=3`, `TOTAL_B=1`, `BR_A=true`, `BR_B_FOR_A=false`, `CLEANED_DISPOSABLE_DBS=true`). Zero Selenium / backend E2E / external HTTP API testing generated per user rule.

## 21. Known Environment Caveats
Local Redis (`6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip remains host-deferred. Zero Selenium / external Python E2E generated per user rule.

## 22. Version History
- `2026-12-23` — Unit 13 implemented, wired, and verified against disposable PostgreSQL (`55` tenant migrations).
- `2026-12-29` — Unit 16 combined parity pass: replaced raw HTTP status literals in `admin-finance-expenses-mock-scenarios.ts` with `HttpStatus.*`, added `class-validator` DTO bounds/enum test in `admin-finance-expenses.service.spec.ts`, and re-verified `expenses` table constraints/totals/isolation on `smart_gym_tenant_audit_disposable`.
