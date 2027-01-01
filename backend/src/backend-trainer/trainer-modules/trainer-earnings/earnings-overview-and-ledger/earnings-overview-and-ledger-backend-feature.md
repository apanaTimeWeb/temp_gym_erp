---
role: trainer
domain: trainer-earnings
submodule: earnings-overview-and-ledger
unit: 16
db_plane: TENANT_DB
owned_tables: []
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Earnings Overview And Ledger — Backend Feature Specification

## 1. Purpose & Responsibility
Serves trainer remuneration KPIs, pending payouts, paginated ledger history (closing `ISSUE-033`), and idempotent `PENDING` salary advance requests using strict integer minor units (paise) and ISO-4217 currency.

## 2. Exact 1:1 Route Ownership
- `GET /api/v1/trainer/earnings` (combined overview + `ISSUE-033` pagination + `meta` + `?format=rag`)
- `GET /api/v1/trainer/trainer_earnings/kpis` (`?format=rag`)
- `GET /api/v1/trainer/trainer_earnings/pending` (`?format=rag`)
- `GET /api/v1/trainer/trainer_earnings/history` (paginated + `meta` + `?format=rag`)
- `POST /api/v1/trainer/trainer_earnings/advance-request` (`@Idempotent()`, `Idempotency-Key`, returns `data: null`)

## 3. Rule 0I 5-Gate Matrix
1. FE route/tab: `earnings_overview_and_ledger`.
2. Transactional lifecycle: Read-side payroll aggregation + `PENDING` salary advance submission.
3. Production TS source file count: `PROD_TS=16` (Goldilocks 5–20; zero duplicate DDL).
4. Standalone tests: Jest unit/contract specs (incl. anti-100×) + offline harness + idempotent seed.
5. DI/sibling isolation: `0` sibling module/service/repo imports; `4/7` core slots.

## 4. Entities & Table Ownership (Rule 39A/B)
- Zero owned tables; zero duplicate DDL/migrations.
- Authorized `TENANT_DB` refs: `payrolls`, `salary_advances` (`admin-finance`), `staff` (`admin-hr`), `coaching_sessions` (`trainer-coaching`), `events_outbox`, `audit_logs`, `idempotency_keys`.

## 5. Multi-Tenancy & Authorization (Rules 0G, 14–16, 83)
- `@Roles(UserRole.TRAINER)` on both CQRS-Lite controllers.
- JWT sole source of `gymId` and `branchId`; `staff.id` resolved from `(gymId, actor.userId)`.
- All reads/writes strictly scoped to authenticated trainer's own `staff_id` + `gym_id` + optional `branch_id` + `deleted_at IS NULL`.

## 6. Validation & Input Contracts (Rule 10, 46, 94, 109)
- `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`).
- `TrainerEarningsQueryDto` extends central `PaginationQueryDto`.
- `RequestTrainerAdvanceDto`: `amount` integer minor units `100000..5000000` (₹1,000–₹50,000, verified 1:1 from FE `AdvanceModal.tsx:79`), `reason` trimmed/sanitized `1..300` (DB `varchar(300)`), `needByDate` strict `YYYY-MM-DD`.

## 7. Response Envelope & Error Taxonomy (Rules 5, 6, 9, 11)
- Canonical `ApiSuccess<T>` / `ApiFailure` via global `ResponseInterceptor` & filters.
- `HttpStatus.*` enums everywhere; typed `TrainerEarnings*Exception` classes (`TRAINER_EARNINGS.*`) + EN/HI i18n keys.

## 8. Pagination, Sorting & Search (Rule 12, 94, ISSUE-033)
- Closes `ISSUE-033`: returns both FE-expected `historyTotal`, `historyPage`, `historyLimit`, `totalPages` AND canonical `meta: PaginationMeta`.
- Allowlisted `SORT_ALLOWLIST` (`date|description|amount|type|status`), parameterized `ILIKE` search.

## 9. RAG Markdown Projection (Rule 117)
- Local `trainer-earnings-overview-and-ledger-rag.mapper.ts` powers `?format=rag` on all 4 `GET` endpoints; converts minor units once for human-readable Markdown only.

## 10. Transactions, Outbox & Audit (Rules 8A, 22, 29, 30, 119)
- `UnitOfWorkService.execute(dataSource, session => ...)` commits `PENDING` `salary_advances` row + 8-field `events_outbox` + redacted `audit_logs`.
- Zero direct `ledger_entries` writes on `PENDING` request (double-entry journal posts only upon admin/manager disbursement — Rule 119).

## 11. Idempotency & Concurrency (Rule 41, 103)
- `@Idempotent()` + `IdempotencyService.executeOnce` on `POST /advance-request` (`Idempotency-Key` / `X-Idempotency-Key`).
- Blocks duplicate open `PENDING` advance request (`409 CONFLICT`).

## 12. Timezone & Date Math (Rule 71)
- Civil `YYYY-MM-DD` validation on `startDate`, `endDate`, and `needByDate`; month-end `dueDate` computed in UTC.

## 13. Enum Parity & Minor-Unit Money (Rules 95, 109)
- Maps DB `payrolls_status_enum` (`PENDING|PARTIAL|PAID`) -> wire (`pending|processing|settled`) and `coach_sess_status_enum` (`COMPLETED`).
- All JSON monetary values remain **integer minor units** (`totalEarnings`, `pendingPayouts`, `taxDeduction`, `amount`, `netPayout`, `tdsDeducted`) + ISO-4217 `currency`. Anti-100× verified (`300000 -> 300000` stored, `INR 3000.00` displayed in RAG).

## 14. Privacy & PII Masking (Rule 35)
- `bank_account_encrypted` ciphertext is NEVER selected/decrypted; emits `bankAccount: 'On File'` only when present.
- Raw `reason` omitted from `events_outbox`, `audit_logs`, and RAG markdown.

## 15. Domain Events (Rule 49, 50)
- `TRAINER_EARNINGS.ADVANCE.REQUESTED`

## 16. Localization (Rule 107)
- Co-located EN & HI error and message catalogs under `overview-and-ledger-locales/{en,hi}/`.

## 17. File Ceilings & Exceptions (Rule 75)
- All 16 production `.ts` files sit strictly inside Rule 75 hard ceilings; zero `ARCHITECTURE-EXCEPTION` needed.

## 18. External Core Contracts (Rule 0G-D)
- `contracts/core-contracts.stub.ts` + `contracts/required-core-contracts.json` (`4/7` slots).

## 19. Mock Scenarios & Offline Harness (14-Gate #8, #9)
- Canonical 8-state catalog (`ACTIVE`, `EMPTY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVER_500`, `TIMEOUT`).
- Standalone `TestingModule` harness + idempotent `WHERE NOT EXISTS` payroll seed helper.

## 20. Verification Matrix & Runtime Status
- Static/unit: `type-check`, `eslint`, `jest`, `test:sql-parity`, `test:encoding`, `build` verified.
- Read-only PG probe on `smart_gym_tenant_audit_disposable`: `payrolls` (17/17 cols + `payrolls_status_enum`), `salary_advances` (16/16 cols + `salary_advances_status_enum`), and `staff` (`bank_account_encrypted`, `currency`, etc.) verified present.
- Live API→PG / Redis / browser runtime: `DEFERRED_TO_HOST_RUNTIME`.

## 21. Known Source Conflicts & Contract Gaps
- `CONTRACT_MISSING`: `payrolls` lacks `tds_minor` column (`taxDeduction`/`tdsDeducted` honestly emit `0`); `staff` lacks `commission_rate`/`commission_tier` columns (`commissionRate` honestly emits `0`, `commissionTier` omitted); `salary_advances` lacks `need_by_date` column (stored safely in `notes` as `Need by: YYYY-MM-DD`).
- `CONFIG_DRIFT`: FE `AdvanceModal` hints ₹30,000 while form allows ₹1,000–₹50,000 (BE validates `100000..5000000` paise matching form schema).
- Resolved in v1.0.1 (2026-12-29): FE `url_config.ts` now uses canonical `/api/v1` prefix on all 5 routes (mixed `/api/v1/trainer/earnings` & `/api/v1/trainer/trainer_earnings/*` preserved 1:1); FE `reason` aligned to DB `varchar(300)`; FE MSW returns `201`/`400 VALIDATION.DTO.FAILED` with `error` + `validationErrors[]`, `totalPages: 0` when empty, `X-Cache: IDEMPOTENCY_HIT`, and `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`; BE adds `escapeLikePattern()` + `ESCAPE '\\'` and Devanagari HI locales.

## 22. Portability & Integration Notes
- Mount `TrainerEarningsModule` inside `BackendTrainerModule`; register event in `EVENT_REGISTRY.TRAINER`. Zero feature `forRoot()` bootstraps.
- Re-open cross-unit parity fix: replaced raw `throw new Error(...)` in `overview-and-ledger-repositories/trainer-earnings-overview-and-ledger-write.repository.ts` with central `extractReturningRows()` + `InternalServerErrorException`, and added unit test coverage for flat, tuple, and empty `RETURNING` shapes.
