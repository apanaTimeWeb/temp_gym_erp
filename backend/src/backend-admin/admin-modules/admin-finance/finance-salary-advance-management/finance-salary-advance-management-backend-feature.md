---
feature: "finance-salary-advance-management"
owner_role: "admin"
domain: "admin-finance"
api_version: "v1"
route_prefix: "/api/v1/admin/hr/advances"
db_target: "TENANT_DB"
owned_tables:
  - "salary_advances"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 13
external_dependency_slots_used: 5
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-29"
---

# Finance Salary Advance Management — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Owns `TENANT_DB.salary_advances` and strictly `POST /api/v1/admin/hr/advances` returning FE-parity `data: null`. `/api/v1/admin/hr/staff*` stays owned by Unit 4 (`hr-staff-management`) and `/api/v1/admin/hr/summary` stays owned by Unit 11 (`finance-staff-ledger-management`). Zero direct writes to sibling `ledger_entries` or `staff`.

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `POST` | `/api/v1/admin/hr/advances` | `CommandController.recordAdvance` | `Idempotency-Key` UUIDv4 | `TIER_2_STANDARD_CRUD` (200ms) |

## 3. Permissions and Role Rules
`@Roles(UserRole.ADMIN)` on `CommandController`; missing actor throws `401 SALARY_ADVANCE.AUTH.UNAUTHENTICATED`.

## 4. Multi-Tenancy & Database Isolation
`gymId` comes strictly from verified `TenantContextService.getGymId()`. `staffId` is verified active inside caller `gym_id` (`404 SALARY_ADVANCE.STAFF.NOT_FOUND` on foreign/deleted staff).

## 5. Owned Schema & Migrations
- Base migration (unchanged): `1766479200000-AdminFinanceAdvances-CreateSalaryAdvancesTable.ts` (`CHK_sal_adv_amt_pos`, FKs to `branches` and `staff`).
- Forward additive migration: `1766481660000-AdminFinanceAdvances-AddAdvanceMetadataAndConstraints.ts` (`notes(500)`, `payment_mode`, `disbursed_at`, `reference_code`, logical `recorded_by_user_id`, `CHK_sal_adv_currency_iso`, `CHK_sal_adv_pay_mode`, `IDX_sal_adv_gym_staff_dt`, `IDX_sal_adv_gym_status_dt`).
- `SalaryAdvanceEntity` registered in `backend/src/database/tenant-entities.registry.ts:90`.

## 6. Same-DB Read-Only Joins
`ReadRepository` checks active `staff` ownership strictly within `gym_id`. Zero sibling writes.

## 7. Multi-Currency Monetary Contract (Rule 109)
Strictly positive integer `amount_minor` (`1..2147483647`) paired with uppercase ISO-4217 `currency` (`CHK_sal_adv_currency_iso`).

## 8. Concurrency & Atomicity
Executes inside `UnitOfWorkService`: `salary_advances` insert + `events_outbox` + `audit_logs` commit atomically.

## 9. Idempotency Contract (Rule 103)
`@Idempotent()` + `IdempotencyService.executeOnce` scoped by `(actorId, gymId, 'POST:/api/v1/admin/hr/advances', key)` with `X-Cache: IDEMPOTENCY_HIT` replay header.

## 10. Events & Transactional Outbox (Rule 50)
Registered in `EVENT_REGISTRY.ADMIN`: `FINANCE.ADVANCE.CREATED` carrying `journalId`, `entryType: 'ADVANCE_GIVEN'`, `staffId`, `branchId`, `amountMinor`, `currency`, `paymentMode`, and `narration`.

## 11. Caching & Invalidation (Rule 106)
Cache version bumps strictly inside `session.onAfterCommit(...)`.

## 12. Disbursement Semantics (Rule 118)
`paymentMode` accepts `CASH | BANK_TRANSFER | UPI | CHEQUE | ONLINE_GATEWAY`; advances recorded via `POST /advances` persist `status = 'DISBURSED'` with UTC `disbursed_at`.

## 13. Security & Sanitization
`sanitizePlainText` on `notes`/`reason`/`referenceCode`; logical `recorded_by_user_id` (zero cross-DB FK); `statement_timeout` enforced & reset; zero raw SQL leaks.

## 14. Validation
`class-validator` + `class-transformer` validate `staffId` (UUID), `amount` (int `1..2147483647`), `currency`, `paymentMode`, `reason`, `notes`, `referenceCode`, and `date` (ISO-8601).

## 15. Error Handling & Envelope
Standard `ApiResponse<null>` / `ApiError` with stable `SALARY_ADVANCE.*` codes (`400`/`401`/`404`/`500`).

## 16. Localization (EN / HI)
`salary-advance-management-locales/{en,hi}/admin-finance-salary-advance-management-{messages,errors}.json` — 1:1 parity verified by contract spec and `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_finance/finance_salary_advance_management`).
2. Entity/lifecycle: 1 aggregate (`salary_advances`).
3. Prod `.ts` source files: `13` (within `5–20` target; Rule 7 split into `read` & `write` repos).
4. Standalone tests: 2 Jest specs, 8-state catalog, DI harness, repeat-safe seed helper.
5. DI/sibling isolation: zero sibling imports; `5/7` core slots.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Mounted in `AdminFinanceModule`; migration `1766481660000` (#58) in `tenant-runtime-migrations.registry.ts`; 1 SLA entry; 1 event in `event-registry.constants.ts`.

## 19. Frontend Contract Parity & FCRs
Logged `FCR-061..FCR-064` (`/api/v1` prefix, `SCREAMING_SNAKE_CASE` `paymentMode`, minor-unit integer `amount` + `currency`, non-UUID mock `staffId` + Unit 4/11 ownership note).

## 20. Test Coverage & Verification Evidence
Unit + contract specs (`2/2` suites, `7/7` tests passed), 8-state catalog, DI harness, repeat-safe seed, and disposable PostgreSQL proof (`58` tenant migrations, `salary_advances` = `16` columns / `3` CHECK constraints / `3` indexes, `BAD_AMT_23514=true`, `BAD_CUR_23514=true`, `BAD_MODE_23514=true`, `OUTBOX=1`, `AUDIT=1`, `ADV_CNT=2`, `ST_A=true`, `ST_B_FOR_A=true`, `CLEANED_DISPOSABLE_DBS=true`). Zero Selenium / backend E2E / HTTP API testing per user rule.

## 21. Known Environment Caveats
Local Redis (`6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip host-deferred.

## 22. Version History
- `2026-12-24` — Unit 16 implemented, wired, and verified against disposable PostgreSQL (`58` tenant migrations).

- `2026-12-29` — Unit 24 parity audit: replaced raw numeric HTTP status codes in `mock-scenarios.ts` and `service.spec.ts` with `HttpStatus.*`; added `class-validator` DTO test covering `CreateSalaryAdvanceDto` (`paymentMode` enum casing + `forbidNonWhitelisted`).
