---
role: trainer
domain: trainer-dashboard
submodule: dashboard-overview
unit: 17
db_plane: TENANT_DB
owned_tables: []
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Dashboard Overview — Backend Feature Specification

## 1. Purpose & Responsibility
Read-only trainer operational overview aggregating live session KPIs, assigned members count, today's attendance, pending workout plans, upcoming sessions, recent member progress, plan distribution, recent members, and today's shift window. Not a financial aggregate.

## 2. Exact 1:1 Route Ownership
- `GET /api/v1/trainer/trainer_dashboard/stats` (`?range=&startDate=&endDate=&format=json|rag`)

## 3. Rule 0I 5-Gate Matrix
1. FE route/tab: `dashboard_overview`.
2. Lifecycle: Single read-only operational dashboard endpoint.
3. Production TS source file count: `PROD_TS=12` (Goldilocks 5–20; zero write DTO/repo/orchestrator).
4. Standalone tests: Jest unit/contract specs + offline `TestingModule` harness.
5. DI/sibling isolation: `0` sibling module/service/repo imports; `2/7` core slots.

## 4. Entities & Table Ownership (Rule 39A/B)
- Zero owned tables; zero duplicate DDL/migrations.
- Authorized read-only `TENANT_DB` refs: `staff`, `branches`, `trainer_availability`, `coaching_sessions`, `pt_assignments`, `assigned_workout_plans`, `attendance_records`, `member_progress_logs`, `members`, `member_subscriptions`, `membership_plans`.

## 5. Multi-Tenancy & Authorization (Rules 0G, 14–16, 83)
- `@Roles(UserRole.TRAINER)`.
- JWT sole source of `gymId` and `branchId`; `staff.id` resolved from `(gymId, actor.userId)`.
- Every SQL slice filters `gym_id`, optional `branch_id`, `trainer_staff_id`, and `deleted_at IS NULL`.

## 6. Validation & Input Contracts (Rule 10, 46)
- `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`).
- Validates `range` preset enum, strict civil `YYYY-MM-DD` dates, `endDate >= startDate`, `format: json|rag`.

## 7. Response Envelope & Error Taxonomy (Rules 5, 6, 9, 11)
- Canonical `ApiSuccess<T>` / `ApiFailure` via global `ResponseInterceptor` & filters.
- `HttpStatus.*` enums everywhere; typed `TrainerDashboard*Exception` classes (`TRAINER_DASHBOARD.*`) + EN/HI i18n keys.

## 8. Pagination, Sorting & Search (Rule 12)
- Non-paginated bounded dashboard overview (top-5 `upcomingSessions`, top-5 `recentMemberProgress`, top-5 `recentMembers`).

## 9. RAG Markdown Projection (Rule 117)
- Local `trainer-dashboard-overview-rag.mapper.ts` powers `?format=rag`; zero internal IDs or raw PII.

## 10. Transactions, Outbox & Audit
- Read-only module — zero DB mutations, zero outbox writes, zero audit mutations.

## 11. Idempotency & Concurrency
- Pure `GET` endpoint (naturally idempotent; no `Idempotency-Key` required).

## 12. Timezone & Date Math (Rule 71)
- Resolves `branches.timezone` (fallback `Asia/Kolkata`) via `Intl.DateTimeFormat('en-CA', { timeZone })` for `today`, `todayDow`, range presets, and `upcomingSessions` `HH:mm` labels.

## 13. Enum Parity (Rule 95)
- Explicit PG casts: `coach_sess_status_enum`, `pt_assignments_status_enum`, `attend_subject_type_enum`, `member_subs_status_enum`.

## 14. Privacy & PII Masking (Rules 35, 53)
- `member_progress_logs.medical_notes_encrypted` is NEVER selected or decrypted. Zero member phone/email/Aadhaar fields selected.

## 15. Domain Events
- `NONE` (read-only overview).

## 16. Localization (Rule 107)
- Co-located EN & HI error and message catalogs under `overview-locales/{en,hi}/`.

## 17. File Ceilings & Exceptions (Rule 75)
- All 12 production `.ts` files sit strictly inside Rule 75 hard ceilings; zero `ARCHITECTURE-EXCEPTION` needed.

## 18. External Core Contracts (Rule 0G-D)
- `contracts/core-contracts.stub.ts` + `contracts/required-core-contracts.json` (`2/7` slots).

## 19. Mock Scenarios & Offline Harness (14-Gate #8, #9)
- Canonical 8-state catalog (`ACTIVE`, `EMPTY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVER_500`, `TIMEOUT`).
- Standalone `TestingModule` harness.

## 20. Verification Matrix & Runtime Status
- Static/unit: `type-check`, `eslint`, `jest`, `test:sql-parity`, `test:encoding`, `build` verified.
- Read-only PG probe on `smart_gym_tenant_audit_disposable`: all 11 referenced tables (`staff`, `branches`, `trainer_availability`, `coaching_sessions`, `pt_assignments`, `assigned_workout_plans`, `attendance_records`, `member_progress_logs`, `members`, `member_subscriptions`, `membership_plans`), 4 enums, and 8 key columns verified present.
- Live API→PG / Redis / browser runtime: `DEFERRED_TO_HOST_RUNTIME`.

## 21. Known Source Conflicts & Contract Gaps
- `CONTRACT_MISSING`: No historical monthly goal-target table exists (`goalCompletionTrend` honestly returns `[]`); `memberGoalCompletionRate` is honestly computed as `completed / (completed + pending) * 100` (`0` when denominator is `0`).
- `CONTRACT_MISSING`: `coaching_sessions` models 1:1 PT sessions only (upcoming sessions emit `type: 'PT'`).
- Resolved in v1.0.1 (2026-12-29): FE `url_config.ts` now uses canonical `/api/v1/trainer/trainer_dashboard/stats` prefix; BE HI locales converted to Devanagari (Rule 107); contract tests assert `ERROR_CATEGORIES` & Devanagari HI.

## 22. Portability & Integration Notes
- Mount `TrainerDashboardModule` inside `BackendTrainerModule`. Zero feature `forRoot()` bootstraps.
