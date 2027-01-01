---
role: trainer
domain: trainer-operations
submodule: operations-trainer-attendance
unit: 13
db_plane: TENANT_DB
owned_tables: []
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Operations Trainer Attendance — Backend Feature Specification

## 1. Purpose & Responsibility
Provides trainer personal attendance history, stats, assigned-member lookup, dual-intent attendance check-in (self check-in + manual member/staff record), and self check-out anchored on tenant-timezone civil dates.

## 2. Exact 1:1 Route Ownership
- `GET /api/v1/trainer/attendance`
- `GET /api/v1/trainer/trainer_attendance/stats`
- `GET /api/v1/trainer/trainer_attendance/today-stats`
- `GET /api/v1/trainer/trainer_attendance/members-basic`
- `POST /api/v1/trainer/attendance`
- `POST /api/v1/trainer/trainer_attendance/checkout/:staffId`

## 3. Rule 0I 5-Gate Matrix
1. FE route/tab: `operations_trainer_attendance` (1:1).
2. Transactional lifecycle: Attendance check-in/out workflow on `TENANT_DB.attendance_records`.
3. Production TS source file count: `PROD_TS=16` (Goldilocks 5–20; zero entity/migration duplicates).
4. Standalone tests: Jest unit/contract specs + offline harness + idempotent seed.
5. DI/sibling isolation: `0` sibling module/service/repo imports; `4/7` core slots.

## 4. Entities & Table Ownership (Rule 39A/B)
- Zero owned tables; zero duplicate DDL/migrations.
- Authorized `TENANT_DB` refs: `attendance_records` (owner: `admin-attendance/attendance-dashboard`, `1766478840000` + `1766481300000`), `staff`, `members`, `branches`, `pt_assignments`, `events_outbox`, `audit_logs`, `idempotency_keys`.

## 5. Multi-Tenancy & Authorization (Rules 0G, 14–16, 83)
- `@Roles(UserRole.TRAINER)` on both CQRS-Lite controllers.
- JWT sole source of `gymId` and `branchId`; `ownStaff.id` resolved from `(gymId, actor.userId)`.
- `STAFF` rows strictly scoped to `subject_id = ownStaff.id`; passing peer `staffId` throws `403 FORBIDDEN`.
- `MEMBER` rows scoped to PT-assigned members (`pt_assignments.trainer_staff_id = ownStaff.id`) or `ar.trainer_id = ownStaff.id`.

## 6. Validation & Input Contracts (Rule 10, 46, 94)
- `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`).
- `TrainerAttendanceListQueryDto` extends central `PaginationQueryDto` (`page` 1-indexed, `limit` 1–100, `format: json|rag`).
- `notes` trimmed & capped at 300 chars (`CHK_attend_notes_len`); `ParseUUIDPipe({ version: '4' })` on `:staffId`.

## 7. Response Envelope & Error Taxonomy (Rules 5, 6, 9, 11)
- Canonical `ApiSuccess<T>` / `ApiFailure` via global `ResponseInterceptor` & filters.
- `HttpStatus.*` enums everywhere; typed exceptions with `TRAINER_ATTENDANCE.*` codes and EN/HI i18n keys.

## 8. Pagination, Sorting & Search (Rule 12, 94)
- Server-side `buildPaginationMeta(total, page, limit)`, allowlisted `sortBy` (`name|type|date|checkIn|checkOut|durationMinutes|checkInMethod`), parameterized `ILIKE` search.

## 9. RAG Markdown Projection (Rule 117)
- Local `trainer-operations-trainer-attendance-rag.mapper.ts` powers `?format=rag` on all 4 `GET` endpoints; strips raw phones & internal IDs.

## 10. Transactions, Outbox & Audit (Rules 8A, 22, 29, 30)
- `UnitOfWorkService.execute(dataSource, session => ...)` commits `attendance_records` + 8-field `events_outbox` + redacted `audit_logs` atomically.

## 11. Idempotency & Concurrency (Rule 41, 103)
- `@Idempotent()` + `IdempotencyService.executeOnce` on both `POST` endpoints (`Idempotency-Key` / `X-Idempotency-Key`).
- `UQ_attend_subject_date_active` PG `23505` mapped to `409 CONFLICT`.
- Check-out conditional `UPDATE ... WHERE check_out_at IS NULL` disambiguates `404` absent vs `409` already checked out.

## 12. Timezone & Date Math (Rule 71)
- Resolves `branches.timezone` (fallback `Asia/Kolkata`) via `Intl.DateTimeFormat('en-CA', { timeZone })`.
- Civil `YYYY-MM-DD` dates + UTC ISO-8601 timestamps; `checkOutAt >= checkInAt` enforced pre-write and by `CHK_attend_checkout_ge_in`.

## 13. Enum Parity (Rule 95)
- Uses exact PG enums `attend_subject_type_enum` (`MEMBER|STAFF`), `attend_status_enum` (`PRESENT|ABSENT|LATE|ON_LEAVE`), `attend_checkin_method_enum` (`QR|MANUAL|BIOMETRIC`).
- Maps DB `MANUAL`/`QR`/`BIOMETRIC` to FE display labels `Manual`/`QR Code`/`Biometric` (no fake `'Self'` DB enum).

## 14. Privacy & PII Masking (Rule 35)
- Phone numbers masked (`******3210`) in all list/lookup responses; `email` omitted from list views; zero PII in RAG markdown or audit logs.

## 15. Domain Events (Rule 49, 50)
- `TRAINER_ATTENDANCE.STAFF.CHECKED_IN`
- `TRAINER_ATTENDANCE.STAFF.CHECKED_OUT`
- `TRAINER_ATTENDANCE.RECORD.CREATED`

## 16. Localization (Rule 107)
- Co-located EN & HI error and message catalogs under `trainer-attendance-locales/{en,hi}/`.

## 17. File Ceilings & Exceptions (Rule 75)
- All 16 production `.ts` files sit strictly inside Rule 75 hard ceilings; zero `ARCHITECTURE-EXCEPTION` needed.

## 18. External Core Contracts (Rule 0G-D)
- `contracts/core-contracts.stub.ts` + `contracts/required-core-contracts.json` (`4/7` slots).

## 19. Mock Scenarios & Offline Harness (14-Gate #8, #9)
- Canonical 8-state catalog (`ACTIVE`, `EMPTY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVER_500`, `TIMEOUT`).
- Standalone `TestingModule` harness + idempotent `ON CONFLICT DO NOTHING` seed helper.

## 20. Verification Matrix & Runtime Status
- Static/unit: `type-check`, `eslint`, `jest`, `test:sql-parity`, `test:encoding` verified in this repo.
- Live PG migrations/queries & Redis `SETNX` / `idempotency_keys` replay: `DEFERRED_TO_HOST_RUNTIME`.
- API E2E / Selenium: `EXPLICITLY_SKIPPED_BY_USER`.

## 21. Known Source Conflicts & Follow-Ups
- FE `url_config.ts` mixes `/trainer/attendance` and `/trainer/trainer_attendance/*` (documented in FE addendum); both preserved verbatim 1:1.
- Shared URL family with pending Unit 14 (`operations-member-attendance`); Unit 14 not started in this approval.

## 22. Portability & Integration Notes
- Mount `OperationsTrainerAttendanceModule` inside `TrainerOperationsModule` -> `BackendTrainerModule`; register 3 events in `EVENT_REGISTRY.TRAINER`. Zero feature `forRoot()` bootstraps.
- `1.0.1` (`2026-12-29`): Unit 16 combined FE+BE audit fixes — added `escapeLikePattern()` + `ESCAPE '\\'` on both `ILIKE` search columns in `read.repository.ts` (Rule 92), reused central `extractReturningRows()` and replaced raw `Error` with `InternalServerErrorException` in `write.repository.ts`, translated HI locale bundles to Devanagari Hindi (Rule 107) with contract tests, and aligned FE `url_config.ts` (`/api/v1`), reactive `usePermissions()`, `@/lib/toast`, and MSW `400`/`201`/fingerprint `X-Cache: IDEMPOTENCY_HIT`/`409`.
