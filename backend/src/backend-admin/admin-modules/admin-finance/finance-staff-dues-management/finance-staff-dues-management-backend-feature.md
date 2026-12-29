---
feature: "finance-staff-dues-management"
owner_role: "admin"
domain: "admin-finance"
api_version: "v1"
route_prefix: "/api/v1/admin/hr/dues"
db_target: "TENANT_DB"
owned_tables:
  - "staff_dues"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 13
external_dependency_slots_used: 5
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-29"
---

# Finance Staff Dues Management — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Owns `TENANT_DB.staff_dues` and strictly `POST /api/v1/admin/hr/dues/pay` returning FE-parity `data: null`. `/api/v1/admin/hr/staff*` stays owned by Unit 4 (`hr-staff-management`) and `/api/v1/admin/hr/summary` stays owned by Unit 11 (`finance-staff-ledger-management`). Zero direct writes to sibling `ledger_entries` or `staff`.

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `POST` | `/api/v1/admin/hr/dues/pay` | `CommandController.payDue` | `Idempotency-Key` UUIDv4 | `TIER_2_STANDARD_CRUD` |

## 3. Permissions and Role Rules
`@Roles(UserRole.ADMIN)` on `CommandController`; missing actor throws `401 STAFF_DUES.AUTH.UNAUTHENTICATED`.

## 4. Multi-Tenancy & Database Isolation
`gymId` comes strictly from verified `TenantContextService.getGymId()`. `staffId` is verified active inside caller `gym_id` (`404 STAFF_DUES.STAFF.NOT_FOUND` on foreign/deleted staff).

## 5. Owned Schema & Migrations
- Base migration (unchanged): `1766479260000-AdminFinanceStaffDues-CreateStaffDuesTable.ts` (`CHK_staff_dues_amts_nn`, FKs to `branches` and `staff`).
- Forward additive migration: `1766481720000-AdminFinanceStaffDues-AddDueMetadataAndConstraints.ts` (`notes(500)`, `payment_mode`, `last_paid_at`, `reference_code`, logical `recorded_by_user_id`, `CHK_staff_dues_currency_iso`, `CHK_staff_dues_balance_math` (`settled_minor <= due_minor`), `CHK_staff_dues_pay_mode`, `IDX_staff_dues_gym_staff_open` partial FIFO index, `IDX_staff_dues_gym_status_dt`).
- `StaffDueEntity` registered in `backend/src/database/tenant-entities.registry.ts:89`.

## 6. Same-DB Read-Only Joins
`ReadRepository` checks active `staff` ownership strictly within `gym_id`. Zero sibling writes.

## 7. Multi-Currency Monetary Contract (Rule 109)
Integer minor units (`due_minor`, `settled_minor`, `amount` in `1..2147483647`) paired with uppercase ISO-4217 `currency` (`CHK_staff_dues_currency_iso`). FIFO locking filters strictly by matching `currency`.

## 8. Concurrency & Atomicity
Executes inside `UnitOfWorkService`: `lockOpenDuesForStaff` locks open/partial `staff_dues` rows `FOR UPDATE ORDER BY created_at ASC, id ASC`, allocates FIFO, preserves existing optional row metadata when omitted on later tranches, updates `staff_dues`, and inserts `events_outbox` + `audit_logs` atomically.

## 9. Idempotency Contract (Rule 103)
`@Idempotent()` + `IdempotencyService.executeOnce` scoped by `(actorId, gymId, 'POST:/api/v1/admin/hr/dues/pay', key)` with `X-Cache: IDEMPOTENCY_HIT` replay header.

## 10. Events & Transactional Outbox (Rule 50)
Registered in `EVENT_REGISTRY.ADMIN`: `FINANCE.STAFF_DUE.PAID` carrying `journalId`, `entryType: 'DUE_PAID'`, `staffId`, `branchId`, `amountMinor`, `currency`, `paymentMode`, `paidAt`, `referenceCode`, `remainingDueMinor`, `allocations`, and `narration`.

## 11. Caching & Invalidation (Rule 106)
Cache version bumps strictly inside `session.onAfterCommit(...)`.

## 12. Payment Mode & Settlement Semantics (Rule 118)
`paymentMode` accepts `CASH | BANK_TRANSFER | UPI | CHEQUE | ONLINE_GATEWAY`; rows transition `OPEN -> PARTIAL -> SETTLED` strictly monotonically, blocking overpayment (`400 STAFF_DUES.AMOUNT.EXCEEDS_DUE` + DB `CHK_staff_dues_balance_math`).

## 13. Security & Sanitization
`sanitizePlainText` on `notes`/`referenceCode` (empty sanitized string coerced to `null`); logical `recorded_by_user_id` (zero cross-DB FK); `statement_timeout` enforced & reset; zero raw SQL leaks.

## 14. Validation
`class-validator` + `class-transformer` validate `staffId` (UUID), `amount` (int `1..2147483647`), `currency`, `paymentMode`, `notes`, `referenceCode`, and `date` (ISO-8601).

## 15. Error Handling & Envelope
Standard `ApiResponse<null>` / `ApiError` with stable `STAFF_DUES.*` codes (`400`/`401`/`404`/`500`).

## 16. Localization (EN / HI)
`staff-dues-management-locales/{en,hi}/admin-finance-staff-dues-management-{messages,errors}.json` — 1:1 parity verified by contract spec and `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_finance/finance_staff_dues_management`).
2. Entity/lifecycle: 1 aggregate (`staff_dues`).
3. Prod `.ts` source files: `13` (within `5–20` target; Rule 7 split into `read` & `write` repos).
4. Standalone tests: 2 Jest specs, 8-state catalog, DI harness, repeat-safe seed helper.
5. DI/sibling isolation: zero sibling imports; `5/7` core slots.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Mounted in `AdminFinanceModule`; migration `1766481720000` (#59) in `tenant-runtime-migrations.registry.ts`; 1 SLA entry; 1 event in `event-registry.constants.ts`.

## 19. Frontend Contract Parity & FCRs
Logged `FCR-065..FCR-068` (`/api/v1` prefix, `SCREAMING_SNAKE_CASE` `paymentMode`, minor-unit integer `amount` + `currency`, non-UUID mock `staffId` + Unit 4/11 ownership note).

## 20. Test Coverage & Verification Evidence
Unit + contract specs (`2/2` suites, `7/7` tests passed), 8-state catalog, DI harness, repeat-safe seed, `type-check=0`, scoped `eslint=0`, `build=0`, `test:sql-parity=0` (`96` migrations / `101` entity files / `97` tables), `test:encoding=0` (`2026` files), `locales:merge=0` (`92` EN + `92` HI), and disposable PostgreSQL proof (`TENANT_MIGRATIONS_RUN=59`, `DUES_COLS=16`, `DUES_CHECKS=["CHK_staff_dues_amts_nn","CHK_staff_dues_balance_math","CHK_staff_dues_currency_iso","CHK_staff_dues_pay_mode"]`, `DUES_IDXS=["IDX_staff_dues_gym_staff_open","IDX_staff_dues_gym_status_dt","PK_staff_dues"]`, `BAD_AMT_23514=true`, `BAD_BAL_23514=true`, `BAD_CUR_23514=true`, `BAD_MODE_23514=true`, `DUE1=50000/SETTLED/notes=true`, `DUE2=20000/PARTIAL`, `DUEB=0/OPEN`, `OUTBOX=1`, `AUDIT=1`, `ST_A=true`, `ST_B_FOR_A=true`, `PG_VERIFY_STAFF_DUES_OK=true`, `CLEANED_DISPOSABLE_DBS=true`). Zero Selenium / backend E2E / HTTP API testing per user rule.

## 21. Known Environment Caveats
Local Redis (`6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip host-deferred.

## 22. Version History
- `2026-12-24` — Unit 17 implemented, wired, and verified against disposable PostgreSQL (`59` tenant migrations).

- `2026-12-29` — Unit 25 parity audit: replaced raw numeric HTTP status codes in `mock-scenarios.ts` and `service.spec.ts` with `HttpStatus.*`; added `class-validator` DTO test covering `PayStaffDueDto` (`paymentMode` enum casing + `forbidNonWhitelisted`).
