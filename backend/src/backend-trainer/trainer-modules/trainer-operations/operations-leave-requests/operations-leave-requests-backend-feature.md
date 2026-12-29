---
role: trainer
domain: trainer-operations
submodule: operations-leave-requests
unit: 15
db_plane: TENANT_DB
owned_tables:
  - TENANT_DB.trainer_leave_requests
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Operations Leave Requests — Backend Feature Specification

## 1. Purpose & Responsibility
Owns trainer leave request listing, submission (with date overlap guard and HTML/XSS sanitization), and soft-withdrawal (`PENDING -> CANCELLED` + `deleted_at = now()`) on `TENANT_DB.trainer_leave_requests`.

## 2. Exact 1:1 Route Ownership
- `GET /api/v1/trainer/trainer_schedule/leaves` (paginated, `?format=rag`)
- `POST /api/v1/trainer/trainer_schedule/leaves` (`@Idempotent()`, `Idempotency-Key`)
- `DELETE /api/v1/trainer/trainer_schedule/leaves/:id` (`@Idempotent()`, `ParseUUIDPipe`, returns `data: null`)
*(Note: `GET /api/v1/trainer/schedule` & `PATCH /api/v1/trainer/trainer_schedule/availability` remain strictly owned by sibling Unit 12 `operations-weekly-availability`.)*

## 3. Rule 0I 5-Gate Matrix
1. FE route/tab: `operations_leave_requests` (`view=leaves`).
2. Entity/lifecycle: Owns `TENANT_DB.trainer_leave_requests` (`1766480700000`).
3. Production TS source file count: `PROD_TS=17` (excl. migrations/contracts/tests; Goldilocks 5–20).
4. Standalone tests: Jest unit/contract specs + offline harness + idempotent seed.
5. DI/sibling isolation: `0` sibling module/service/repo imports; `4/7` core slots.

## 4. Entities & Table Ownership (Rule 39A/B)
- Owns `TENANT_DB.trainer_leave_requests` via preserved `trainer-leave-request.entity.ts` + `1766480700000-TrainerLeaves-CreateLeaveRequestsTable.ts`.
- Read-only `TENANT_DB.staff` lookup for JWT `user_id -> staff.id`.

## 5. Multi-Tenancy & Authorization (Rules 0G, 14–16, 83)
- `@Roles(UserRole.TRAINER)` on both CQRS-Lite controllers.
- JWT sole source of `gymId` and `branchId`; `staff.id` resolved from `(gymId, actor.userId)`.
- Trainers can only list, create, and withdraw their own leave rows (`403 FORBIDDEN` on peer leave ID).

## 6. Validation & Input Contracts (Rule 10, 46, 94)
- `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`).
- `TrainerLeavesListQueryDto` extends central `PaginationQueryDto` (`status?: PENDING|APPROVED|REJECTED`).
- `reason` trimmed, HTML/control-char stripped, `min(5)` / `max(300)` matching DB `varchar(300)` (`CONFIG_DRIFT` vs FE `max(500)` logged in §21).
- `attachmentUrl` optional HTTP/HTTPS URL (`max 2048`).

## 7. Response Envelope & Error Taxonomy (Rules 5, 6, 9, 11)
- Canonical `ApiSuccess<T>` / `ApiFailure` via global `ResponseInterceptor` & filters.
- `HttpStatus.*` enums everywhere; typed `TrainerLeave*Exception` classes (`TRAINER_LEAVES.*`) + EN/HI i18n keys.

## 8. Pagination, Sorting & Search (Rule 12, 94)
- `buildPaginationMeta(total, page, limit)`, stable order `start_date DESC, created_at DESC, id DESC`, excludes `CANCELLED` rows to match FE Zod.

## 9. RAG Markdown Projection (Rule 117)
- Local `trainer-operations-leave-requests-rag.mapper.ts` powers `?format=rag`; omits raw free-text `reason` and internal IDs.

## 10. Transactions, Outbox & Audit (Rules 8A, 22, 29, 30)
- `UnitOfWorkService.execute(dataSource, session => ...)` commits `trainer_leave_requests` + 8-field `events_outbox` + redacted `audit_logs` atomically.
- Raw free-text `reason` omitted from `events_outbox` and `audit_logs`.

## 11. Idempotency & Concurrency (Rule 41, 103)
- `@Idempotent()` + `IdempotencyService.executeOnce` on `POST` & `DELETE` (`Idempotency-Key` / `X-Idempotency-Key`).
- Soft-withdraw conditional `UPDATE ... WHERE status = 'PENDING' AND deleted_at IS NULL RETURNING` disambiguates `404`/`403`/`409`.

## 12. Timezone & Date Math (Rule 71)
- Strict civil `YYYY-MM-DD` validation (rejects invalid calendar dates); inclusive `totalDays` computed in UTC midnight arithmetic (`CHK_tr_leaves_date_range`).

## 13. Enum Parity (Rule 95)
- `tr_leaves_status_enum`: `PENDING | APPROVED | REJECTED | CANCELLED`; wire filters out `CANCELLED` to match FE Zod `PENDING | APPROVED | REJECTED`.

## 14. Privacy & PII Masking (Rule 35)
- Free-text `reason` excluded from `events_outbox`, `audit_logs`, and RAG markdown.

## 15. Domain Events (Rule 49, 50)
- `TRAINER_LEAVES.LEAVE.CREATED`
- `TRAINER_LEAVES.LEAVE.WITHDRAWN`

## 16. Localization (Rule 107)
- Co-located EN & HI error and message catalogs under `leave-requests-locales/{en,hi}/`.

## 17. File Ceilings & Exceptions (Rule 75)
- All 17 production `.ts` files sit strictly inside Rule 75 hard ceilings; zero `ARCHITECTURE-EXCEPTION` needed.

## 18. External Core Contracts (Rule 0G-D)
- `contracts/core-contracts.stub.ts` + `contracts/required-core-contracts.json` (`4/7` slots).

## 19. Mock Scenarios & Offline Harness (14-Gate #8, #9)
- Canonical 8-state catalog (`ACTIVE`, `EMPTY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVER_500`, `TIMEOUT`).
- Standalone `TestingModule` harness + idempotent `WHERE NOT EXISTS` seed helper.

## 20. Verification Matrix & Runtime Status
- Static/unit: `type-check`, `eslint`, `jest`, `test:sql-parity`, `test:encoding` verified.
- Live PG migration/SQL execution, `information_schema`/`pg_catalog` diff, and Redis `SETNX` / PG `idempotency_keys` replay: `DEFERRED_TO_HOST_RUNTIME`.
- API E2E / Selenium: `EXPLICITLY_SKIPPED_BY_USER`.

## 21. Known Source Conflicts & Contract Gaps
- `CONTRACT_MISSING`: `trainer_leave_requests` lacks `leave_type`, `attachment_url`, `manager_notes`, `approved_by`, and `rejected_reason` columns (`POST` echoes requested `leaveType`/`attachmentUrl`; `GET` emits `'Other'`).
- `CONFIG_DRIFT`: FE Zod allows `reason max(500)` vs DB `reason varchar(300)` (BE enforces `max(300)`).
- FE `url_config.ts` omits `/api/v1` prefix (Rule 26); FE MSW returns `422` vs BE canonical `400` (Rule 98).

## 22. Portability & Integration Notes
- Mount `OperationsLeaveRequestsModule` inside `TrainerOperationsModule` -> `BackendTrainerModule` (completes **4/4** `trainer-operations`); register 2 events in `EVENT_REGISTRY.TRAINER`. Zero feature `forRoot()` bootstraps.
- `1.0.1` (`2026-12-29`): Unit 14 combined FE+BE audit fixes — translated HI locale bundles to Devanagari Hindi (Rule 107), reused central `extractReturningRows()` and replaced raw `Error` with `InternalServerErrorException` in `write.repository.ts`, added Devanagari & `ERROR_CATEGORIES.*` contract assertions, verified `trainer_leave_requests` (11 cols, `CHK_tr_leaves_date_range`, 2 FKs, `tr_leaves_status_enum`) read-only on both `smart_gym_tenant_audit_disposable` and `smart_gym_tenant_demo`, and resolved FE `CONFIG_DRIFT` (`reason` 500→300), `/api/v1` prefix, and MSW `422`→`400` parity.
