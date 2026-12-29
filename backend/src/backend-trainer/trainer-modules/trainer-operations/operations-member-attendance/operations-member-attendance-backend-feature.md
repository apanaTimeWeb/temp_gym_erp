---
role: trainer
domain: trainer-operations
submodule: operations-member-attendance
unit: 14
db_plane: TENANT_DB
owned_tables: []
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Operations Member Attendance — Backend Feature Specification

## 1. Purpose & Responsibility
Provides trainer-managed member attendance listing (`sessionType` filter/mapping), stats (`?date=` / `?range=`), PT-assigned member dropdown lookup, member attendance marking, and open member attendance check-out by record ID.

## 2. Exact Non-Colliding Route Ownership
Dedicated prefix `/api/v1/trainer/trainer_member_attendance` (avoids Express route collision with Unit 13 `operations-trainer-attendance` on `/trainer/attendance` & `/trainer/trainer_attendance/*`):
- `GET /api/v1/trainer/trainer_member_attendance`
- `GET /api/v1/trainer/trainer_member_attendance/stats`
- `GET /api/v1/trainer/trainer_member_attendance/today-stats`
- `GET /api/v1/trainer/trainer_member_attendance/members-basic`
- `POST /api/v1/trainer/trainer_member_attendance`
- `POST /api/v1/trainer/trainer_member_attendance/checkout/:id`

## 3. Rule 0I 5-Gate Matrix
1. FE route/tab: `operations_member_attendance` (`forcedTab: MEMBERS`).
2. Transactional lifecycle: PT-assigned member attendance mark & check-out on `TENANT_DB.attendance_records`.
3. Production TS source file count: `PROD_TS=16` (Goldilocks 5–20; zero duplicate entity/migration DDL).
4. Standalone tests: Jest unit/contract specs + offline harness + idempotent seed.
5. DI/sibling isolation: `0` sibling module/service/repo imports; `4/7` core slots.

## 4. Entities & Table Ownership (Rule 39A/B)
- Zero owned tables; zero duplicate DDL/migrations.
- Authorized `TENANT_DB` refs: `attendance_records` (`admin-attendance/attendance-dashboard`, `1766478840000` + `1766481300000`), `staff`, `members`, `branches`, `pt_assignments`, `events_outbox`, `audit_logs`, `idempotency_keys`.

## 5. Multi-Tenancy & Authorization (Rules 0G, 14–16, 83)
- `@Roles(UserRole.TRAINER)` on both CQRS-Lite controllers.
- JWT sole source of `gymId` and `branchId`; `ownStaff.id` resolved from `(gymId, actor.userId)`.
- `MEMBER` rows strictly scoped via `pt_assignments.trainer_staff_id = ownStaff.id` or `ar.trainer_id = ownStaff.id`.
- Marking/check-out on unassigned member -> `403 FORBIDDEN`; absent/other-gym record or member -> `404 NOT_FOUND`.

## 6. Validation & Input Contracts (Rule 10, 46, 94)
- `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`).
- `MemberAttendanceListQueryDto` extends central `PaginationQueryDto` (`page` 1-indexed, `limit` 1–100, `format: json|rag`).
- `notes` trimmed & capped at 300 chars matching `CHK_attend_notes_len` (FE Zod allows `500` — `CONFIG_DRIFT` logged in §21).
- `search` max 120 chars; `ParseUUIDPipe({ version: '4' })` on `:id`.

## 7. Response Envelope & Error Taxonomy (Rules 5, 6, 9, 11)
- Canonical `ApiSuccess<T>` / `ApiFailure` via global `ResponseInterceptor` & filters.
- `HttpStatus.*` enums everywhere; typed `MemberAttendance*Exception` classes (`TRAINER_MEMBER_ATTENDANCE.*`) + EN/HI i18n keys.

## 8. Pagination, Sorting & Search (Rule 12, 94)
- Server-side `buildPaginationMeta(total, page, limit)`, allowlisted `SORT_ALLOWLIST`, parameterized `ILIKE` search, `sessionType` filter.

## 9. RAG Markdown Projection (Rule 117)
- Local `trainer-operations-member-attendance-rag.mapper.ts` powers `?format=rag` on all 4 `GET` endpoints; zero raw phones or internal IDs.

## 10. Transactions, Outbox & Audit (Rules 8A, 22, 29, 30)
- `UnitOfWorkService.execute(dataSource, session => ...)` commits `attendance_records` + 8-field `events_outbox` + redacted `audit_logs` atomically.

## 11. Idempotency & Concurrency (Rule 41, 103)
- `@Idempotent()` + `IdempotencyService.executeOnce` on both `POST` endpoints (`Idempotency-Key` / `X-Idempotency-Key`).
- `UQ_attend_subject_date_active` PG `23505` -> `409 CONFLICT`.
- Conditional `UPDATE ... WHERE check_out_at IS NULL RETURNING` disambiguates `404` absent vs `403` unassigned vs `409` already checked out.

## 12. Timezone & Date Math (Rule 71)
- Uses `branches.timezone` (fallback `Asia/Kolkata`) via `Intl.DateTimeFormat('en-CA', { timeZone })`.
- Civil `YYYY-MM-DD` dates + UTC ISO-8601 timestamps; `checkOutAt >= checkInAt` enforced pre-write and by `CHK_attend_checkout_ge_in`.

## 13. Enum Parity (Rule 95)
- Bidirectional mapping for `sessionType`: `'General' <-> 'GENERAL'`, `'PT' <-> 'PT'`, `'Class' <-> 'CLASS'` (`attend_session_type_enum`).
- `checkInMethod`: DB `MANUAL|QR|BIOMETRIC` (`attend_checkin_method_enum`) -> `'Manual'|'QR Code'|'Biometric'`.

## 14. Privacy & PII Masking (Rule 35)
- Member phones masked (`******3210`) on read/lookup; zero raw PII in RAG markdown, outbox payloads, or audit logs.

## 15. Domain Events (Rule 49, 50)
- `TRAINER_MEMBER_ATTENDANCE.RECORD.CREATED`
- `TRAINER_MEMBER_ATTENDANCE.RECORD.CHECKED_OUT`

## 16. Localization (Rule 107)
- Co-located EN & HI error and message catalogs under `member-attendance-locales/{en,hi}/`.

## 17. File Ceilings & Exceptions (Rule 75)
- All 16 production `.ts` files sit strictly inside Rule 75 hard ceilings; zero `ARCHITECTURE-EXCEPTION` needed.

## 18. External Core Contracts (Rule 0G-D)
- `contracts/core-contracts.stub.ts` + `contracts/required-core-contracts.json` (`4/7` slots).

## 19. Mock Scenarios & Offline Harness (14-Gate #8, #9)
- Canonical 8-state catalog (`ACTIVE`, `EMPTY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVER_500`, `TIMEOUT`).
- Standalone `TestingModule` harness + idempotent `ON CONFLICT DO NOTHING` seed helper.

## 20. Verification Matrix & Runtime Status
- Static/unit: `type-check`, `eslint`, `jest`, `test:sql-parity`, `test:encoding` verified.
- Live PG SQL execution, `information_schema`/`pg_catalog` diff, and Redis `SETNX` / PG `idempotency_keys` replay: `DEFERRED_TO_HOST_RUNTIME`.
- API E2E / Selenium: `EXPLICITLY_SKIPPED_BY_USER`.

## 21. Known Source Conflicts & Contract Gaps
- `SOURCE_CONFLICT` / `FRONTEND_CHANGE_REQUIRED`: FE `operations_member_attendance/config/trainer_operations_member_attendance.url_config.ts` duplicates Unit 13's `/trainer/attendance` & `/trainer/trainer_attendance/*` paths. Unit 13 serves those paths; Unit 14 exposes non-colliding `/api/v1/trainer/trainer_member_attendance/*`.
- `CONFIG_DRIFT`: FE form Zod allows `notes` `max(500)` while PG `attendance_records.admin_notes` is `varchar(300)` (`CHK_attend_notes_len`); BE strictly enforces `max(300)`.
- FE `url_config.ts` omits `/api/v1` prefix (Rule 26); FE MSW uses `422` vs BE canonical `400` (Rule 98).

## 22. Portability & Integration Notes
- Mount `OperationsMemberAttendanceModule` inside `TrainerOperationsModule` -> `BackendTrainerModule`; register 2 events in `EVENT_REGISTRY.TRAINER`. Zero feature `forRoot()` bootstraps.
- `1.0.1` (`2026-12-29`): Unit 15 combined FE+BE audit fixes — added `escapeLikePattern()` + `ESCAPE '\\'` on `ILIKE` search in `read.repository.ts` (Rule 92), reused central `extractReturningRows()` and replaced raw `Error` with `InternalServerErrorException` in `write.repository.ts`, translated HI locale bundles to Devanagari Hindi (Rule 107) with contract tests, verified `attendance_records` (18 cols, 4 enums, `CHK_attend_checkout_ge_in`, `CHK_attend_notes_len`, 2 FKs) read-only on `smart_gym_tenant_audit_disposable` (drift noted on `demo`, untouched), and resolved FE `SOURCE_CONFLICT` (`url_config.ts` → `/api/v1/trainer/trainer_member_attendance/*`), `notes` `500`→`300` parity, and MSW `422`→`400`/`201`/fingerprint `X-Cache: IDEMPOTENCY_HIT`/`409`.
