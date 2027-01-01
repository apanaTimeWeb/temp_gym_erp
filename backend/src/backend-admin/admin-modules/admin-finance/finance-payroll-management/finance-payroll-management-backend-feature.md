---
feature: "finance-payroll-management"
owner_role: "admin"
domain: "admin-finance"
api_version: "v1"
route_prefix: "/api/v1/admin/hr/payrolls"
db_target: "TENANT_DB"
owned_tables:
  - "payrolls"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 19
external_dependency_slots_used: 5
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-29"
---

# Finance Payroll Management — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Owns `TENANT_DB.payrolls` plus 3 HTTP endpoints (`GET`, `POST`, `PATCH /:id`). `/api/v1/admin/hr/staff*` stays owned by Unit 4 (`hr-staff-management`) and `/api/v1/admin/hr/summary` stays owned by Unit 11 (`finance-staff-ledger-management`). Zero direct writes to sibling `ledger_entries`.

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/hr/payrolls` | `QueryController.fetchPayrolls` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |
| `POST` | `/api/v1/admin/hr/payrolls` | `CommandController.createPayroll` | `Idempotency-Key` UUIDv4 | `TIER_2_STANDARD_CRUD` (200ms) |
| `PATCH` | `/api/v1/admin/hr/payrolls/:id` | `CommandController.updatePayroll` | `Idempotency-Key` UUIDv4 | `TIER_2_STANDARD_CRUD` (200ms) |

## 3. Permissions and Role Rules
`@Roles(UserRole.ADMIN)` on both controllers; missing actor throws `401 PAYROLL.AUTH.UNAUTHENTICATED`.

## 4. Multi-Tenancy & Database Isolation
`gymId` comes strictly from verified `TenantContextService.getGymId()`. `staffId` and optional `branchId` are verified inside caller `gym_id` (`404` on foreign/deleted IDs).

## 5. Owned Schema & Migrations
- Base migration (unchanged): `1766479140000-AdminFinancePayroll-CreatePayrollsTable.ts` (`UQ_payrolls_staff_month_active`, `CHK_payrolls_month_fmt`, `CHK_payrolls_amts_nn`).
- Forward additive migration: `1766481600000-AdminFinancePayroll-AddPayrollMetadataAndConstraints.ts` (`paid_at`, `payment_mode`, `notes`, `reference_code`, `CHK_payrolls_currency_iso`, `CHK_payrolls_month_strict`, `CHK_payrolls_balance_math`, `CHK_payrolls_pay_mode`, `IDX_payrolls_gym_month_status`, `IDX_payrolls_gym_branch_month`).
- `PayrollEntity` registered in `backend/src/database/tenant-entities.registry.ts:89`.

## 6. Same-DB Read-Only Joins
`ReadRepository` joins `staff` (`full_name`, `role_code`) and checks `branches` strictly inside `gym_id`. Zero sibling writes.

## 7. Multi-Currency Monetary Contract (Rule 109)
Integer minor units (`total_minor`, `paid_minor`, `pending_minor`) paired with uppercase ISO-4217 `currency`. DB CHECK `CHK_payrolls_balance_math` enforces `paid_minor <= total_minor AND pending_minor = total_minor - paid_minor`.

## 8. Concurrency & Monotonic Paid Guard (Rule 119)
`PATCH /:id` runs inside `UnitOfWorkService` with `pessimistic_write` (`FOR UPDATE`) locking. Decreasing `paidMinor` throws `409 PAYROLL.PAYMENT.REVERSAL_REQUIRED` — disbursements must be reversed via compensating journal entry, never erased.

## 9. Idempotency Contract (Rule 103)
`POST` and `PATCH` carry `@Idempotent()` and execute through `IdempotencyService.executeOnce` scoped by `(actorId, gymId, endpoint, key)` with `X-Cache: IDEMPOTENCY_HIT` replay header. `GET` is exempt.

## 10. Events & Transactional Outbox (Rule 50)
Registered in `EVENT_REGISTRY.ADMIN` and written atomically with `audit_logs` inside `UnitOfWork`:
- `PAYROLL.RECORD.CREATED` (carries `journalId` + `entryType: 'SALARY_GENERATED'`)
- `PAYROLL.RECORD.UPDATED`
- `PAYROLL.RECORD.PAID` (emitted when initial `paidMinor > 0` or `paidDeltaMinor > 0`, carries `journalId` + `entryType: 'SALARY_PAID'` + `paidDeltaMinor`)

## 11. Caching & Invalidation (Rule 106)
Versioned keys `cache:admin-finance-payroll:{gymId}:list:{ver}:...:{sha256(search)}`, TTL `45s`. Cache version bumps strictly inside `session.onAfterCommit(...)`.

## 12. Status Derivation & Payment Modes (Rule 118)
- `status`: `PAID` if `total === 0 || paid === total`; `PARTIAL` if `paid > 0`; else `PENDING`.
- `paymentMode`: `CASH | BANK_TRANSFER | UPI | CHEQUE | ONLINE_GATEWAY`.

## 13. Security & Sanitization
`sanitizePlainText` on `notes`/`referenceCode`, `ILIKE ... ESCAPE '\'`, SHA-256 `searchHash`, `statement_timeout` enforced & reset, zero raw SQL/exception leaks.

## 14. Validation & Sorting
`class-validator` + `class-transformer` validate query/body DTOs, strict `PERIOD_MONTH`, ISO-4217 `currency`, UUID `staffId` / `:id`, and allowlisted `PAYROLL_SORT_COLUMN_MAP`.

## 15. Error Handling & Envelope
Standard `ApiResponse<T>` / `ApiError` with stable `PAYROLL.*` codes (`400`/`401`/`404`/`409`/`500`).

## 16. Localization (EN / HI)
`payroll-management-locales/{en,hi}/admin-finance-payroll-management-{messages,errors}.json` — 1:1 parity verified by contract spec and `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_finance/finance_payroll_management`).
2. Entity/lifecycle: 1 aggregate (`payrolls`).
3. Prod `.ts` source files: `19` (within `5–20` target; Rule 7 split into `read` & `write` repos).
4. Standalone tests: 2 Jest specs, 8-state catalog, DI harness, repeat-safe seed helper.
5. DI/sibling isolation: zero sibling imports; `5/7` core slots.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Mounted in `AdminFinanceModule`; migration `1766481600000` (#57) in `tenant-runtime-migrations.registry.ts`; 3 SLA entries in `endpoint-sla.registry.ts`; 3 events in `event-registry.constants.ts`.

## 19. Frontend Contract Parity & FCRs
Logged `FCR-057..FCR-060` (`/api/v1` prefix, `SCREAMING_SNAKE_CASE` `paymentMode`, consume `currency`/`*Minor`/`referenceCode`/nullable `paidAt`, replace non-UUID mock IDs `pr1`/`s1` + keep `/admin/hr/staff*` & `/summary` owned by Units 4 & 11).

## 20. Test Coverage & Verification Evidence
Unit + contract specs (`2/2` suites, `8/8` tests passed), 8-state catalog, DI harness, repeat-safe seed, and disposable PostgreSQL proof (`57` tenant migrations, `payrolls` = `17` columns / `6` CHECK constraints / `4` indexes incl. `UQ_payrolls_staff_month_active`, `DUP_RUN_23505=true`, `BAD_CUR_23514=true`, `BAD_BAL_23514=true`, `BAD_MONTH_23514=true`, `BAD_MODE_23514=true`, `OUTBOX=1`, `AUDIT=1`, `TOTAL_A=1`, `STATUS_A=PAID`, `ESC_SEARCH=1`, `TOTAL_B=1`, `ST_B_FOR_A=true`, `CLEANED_DISPOSABLE_DBS=true`). Zero Selenium / backend E2E / HTTP API testing per user rule.

## 21. Known Environment Caveats
Local Redis (`6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip host-deferred.

## 22. Version History
- `2026-12-29` — Unit 19 parity audit: replaced raw numeric HTTP status codes in `mock-scenarios.ts` and `service.spec.ts` with `HttpStatus.*`; added `class-validator` DTO validation test covering `AdminPayrollsListQueryDto`, `CreatePayrollDto`, and `UpdatePayrollDto` (`forbidNonWhitelisted`).
- `2026-12-24` — Unit 15 implemented, wired, and verified against disposable PostgreSQL (`57` tenant migrations).
