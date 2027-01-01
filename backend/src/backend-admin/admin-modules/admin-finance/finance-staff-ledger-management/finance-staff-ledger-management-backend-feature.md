---
feature: "finance-staff-ledger-management"
owner_role: "admin"
domain: "admin-finance"
api_version: "v1"
route_prefix: "/api/v1/admin/hr"
db_target: "TENANT_DB"
owned_tables:
  - "ledger_accounts"
  - "ledger_entries"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 17
external_dependency_slots_used: 3
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-29"
---

# Finance Staff Ledger Management — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Owns the authoritative Chart of Accounts (`ledger_accounts`) and immutable double-entry journal table (`ledger_entries`) plus read-only endpoints for HR/finance summary KPIs and per-staff running-balance ledgers. `GET /api/v1/admin/hr/staff` remains owned by `admin-hr/hr-staff-management` (Unit 4) — zero route duplication.

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/hr/summary` | `QueryController.fetchSummary` | N/A (GET) | `TIER_3_COMPLEX_SYNC` (500ms) |
| `GET` | `/api/v1/admin/hr/staff/:id/ledger` | `QueryController.fetchStaffLedger` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |

## 3. Permissions and Role Rules
`@Roles(UserRole.ADMIN)` on `QueryController`; missing actor context throws `401 STAFF_LEDGER.AUTH.UNAUTHENTICATED`.

## 4. Multi-Tenancy & Database Isolation
`gymId` comes strictly from verified `TenantContextService.getGymId()`. Branch and staff IDs are verified against caller `gym_id` (`404` on foreign/missing ID).

## 5. Owned Schema & Migrations
- Base migration (unchanged): `1766478900000-AdminFinanceLedger-CreateLedgerTables.ts` (zero `deleted_at` on `ledger_entries`).
- Forward additive migration: `1766481360000-AdminFinanceLedger-AddIntegrityConstraintsAndTriggers.ts` (`CHK_ledger_acc_code_nn`, `CHK_ledger_ent_currency_iso`, `IDX_ledger_ent_gym_staff_dt`, `IDX_ledger_ent_gym_type_cur`, `TRG_ledger_entries_no_mut` immutability trigger raising `55000`, `TRG_ledger_journal_bal` deferred constraint trigger raising `23514` on unbalanced journals).
- Both entities registered in `tenant-entities.registry.ts:71-72`.

## 6. Same-DB Read-Only Joins
`SummaryReadRepository` reads `staff`, `branches`, `payrolls`, `staff_dues`, `ledger_entries`, and `tenant_settings` strictly within `gym_id`. Zero writes to sibling tables.

## 7. Multi-Currency Monetary & BIGINT Contract (Rules 109 & 119)
- `amount_minor` is `BIGINT > 0` paired with ISO-4217 uppercase 3-letter `currency`.
- All running balances and summary totals use exact JavaScript `BigInt` math and SQL `::bigint` / `::numeric` (zero floating-point drift).
- Mixed-currency guard computes per-currency running balances in a `Map<string, bigint>()` and aggregates summary KPIs per `primary_currency` while flagging `hasMixedCurrencies`.

## 8. Concurrency & Double-Entry Atomicity (Rule 119)
Database constraint trigger `TRG_ledger_journal_bal` (`DEFERRABLE INITIALLY DEFERRED`) mathematically guarantees `SUM(DEBIT) == SUM(CREDIT)` per `(gym_id, journal_id, currency)` at `COMMIT`. `TRG_ledger_entries_no_mut` forbids `UPDATE`/`DELETE`.

## 9. Idempotency Contract (Rule 103)
Not applicable (`—`): both exposed HTTP endpoints are read-only GET queries (exempt from `Idempotency-Key`).

## 10. Events & Outbox (Rule 50)
Read-only query surface; domain events are emitted by write-owner modules posting balanced journals.

## 11. Caching & Invalidation (Rule 106)
Scoped cache keys `cache:admin-finance-staff-ledger:{gymId}:{summary|ledger}:*`, TTL `45s`.

## 12. Analytics Metric Provenance (Rule 118)
- `totalStaff` / `activeStaff`: `TENANT_DB.staff` (`deleted_at IS NULL`).
- `totalSalaryThisMonth`, `totalSalaryPaid`, `paidCount`, `pendingCount`: `TENANT_DB.payrolls` for current tenant-TZ `period_month`.
- `totalSalaryDue`: `payrolls.pending_minor` + open/partial `staff_dues` remaining (`GREATEST(0, due_minor - settled_minor)`).
- `totalAdvanceGiven`: immutable `TENANT_DB.ledger_entries` (`entry_type = 'ADVANCE_GIVEN' AND direction = 'DEBIT'`).

## 13. Security & Sanitization
Parameterized SQL, `statement_timeout` enforced & reset, zero raw SQL/exception leaks.

## 14. Validation & Sorting
`class-validator` validates `?branchId`, `?sortKey`, `?sortDir`, `?format`. Running balances are computed chronologically first, then sorted deterministically without distorting balance values.

## 15. Error Handling & Envelope
Standard `ApiResponse<T>` / `ApiError` with stable `STAFF_LEDGER.*` codes.

## 16. Localization (EN / HI)
`staff-ledger-management-locales/{en,hi}/admin-finance-staff-ledger-management-{messages,errors}.json` — 1:1 parity verified by contract spec & `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_finance/finance_staff_ledger_management`).
2. Entity/lifecycle: 1 aggregate (`ledger_accounts` + immutable `ledger_entries`).
3. Prod `.ts` source files: `17` (within `5–20` target; Rule 7 split into ledger-read & summary-read repos).
4. Standalone tests: 2 Jest specs, 8-state fixture catalog, DI harness, repeat-safe CoA + balanced journal seed helper.
5. DI/sibling isolation: zero sibling imports; `3/7` core slots.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Mounted in new `AdminFinanceModule` inside `BackendAdminModule`; migration `1766481360000` (#53) in `tenant-runtime-migrations.registry.ts`; 2 SLA entries.

## 19. Frontend Contract Parity & FCRs
Logged `FCR-041..FCR-044` (`/api/v1` prefix, `SCREAMING_SNAKE_CASE` entry/payment enums, signed `balanceMinor` + `currency` + `hasMixedCurrencies` + UUID IDs, and ownership note on `/admin/hr/staff`).

## 20. Test Coverage & Verification Evidence
Unit + contract specs, 8-state catalog, harness, repeat-safe CoA & balanced journal seed, and disposable PostgreSQL proof (53 migrations, immutability `55000` on UPDATE/DELETE, unbalanced journal rejected `23514` at COMMIT, balanced DEBIT/CREDIT accepted, mixed-currency INR/USD safety, `badCurrency23514`, `negAmt23514`, A/B isolation).

## 21. Known Environment Caveats
Local Redis (`6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip remains host-deferred.

## 22. Version History
- `2026-12-23` — Unit 11 implemented, wired, and verified against disposable PostgreSQL (`53` tenant migrations).

- `2026-12-29` — Unit 26 parity audit: replaced raw numeric HTTP status literals in `mock-scenarios.ts` with `HttpStatus.*`; added `class-validator` DTO test covering `StaffLedgerSummaryQueryDto` & `StaffLedgerListQueryDto` (`forbidNonWhitelisted`).
