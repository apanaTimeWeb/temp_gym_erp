---
role: trainer
domain: trainer-coaching
submodule: coaching-workout-plans
tier: 4
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
runtime_status: DEFERRED_TO_HOST_RUNTIME
owned_tables: []
core_slots_used: 4
core_slots_budget: 7
---

# Backend Feature Specification — `coaching-workout-plans`

## 1. Purpose & Business Scope
Owns gym workout plan template browsing, creation, editing, soft-deletion, trainer-assigned member selector lookup, and batch plan assignment to PT-assigned members. Exercise library endpoints remain strictly owned by sibling `coaching-exercise-management`.

## 2. 1:1 Frontend Mapping & Route Prefix
Maps 1:1 to `frontend/src/app/frontend_trainer/trainer_coaching/coaching_workout_plans/` at `/api/v1/trainer/trainer_workout/{workouts,assigned-members}`.

## 3. Rule 0I Five-Gate Evaluation
- (a) Route/tab: Dedicated workout plans screen.
- (b) Entity lifecycle: `workout_plans` + `assigned_workout_plans` assignment lifecycle.
- (c) Source file count: `16` production `.ts` files (`5–20` target).
- (d) Standalone tests: Jest unit + contract + 8-state harness.
- (e) Isolation: Zero sibling module imports, `4/7` core slots.
Decision: KEEP COHESIVE.

## 4. Directory Structure
Tier-4 `{cap}-{artifact}/` layout under `workout-plans-*` with `contracts/`, locales `{en,hi}`, docs, and tests.

## 5. Owned & Referenced Tables (Rules 39A/39B)
Owned: NONE (zero duplicate DDL). Reused `TENANT_DB`: `workout_plans`, `assigned_workout_plans` (owner: `backend-manager/workout-plan-management`), `staff`, `members`, `pt_assignments`, `events_outbox`, `audit_logs`, `idempotency_keys`.

## 6. API Endpoints
- `GET /api/v1/trainer/trainer_workout/workouts` (`?format=rag`, `PaginationMeta`)
- `GET /api/v1/trainer/trainer_workout/assigned-members` (`?format=rag`)
- `POST /api/v1/trainer/trainer_workout/workouts` (`@Idempotent()`, `201`)
- `PATCH /api/v1/trainer/trainer_workout/workouts/:id` (`@Idempotent()`, `200`)
- `POST /api/v1/trainer/trainer_workout/workouts/:id/assign` (`@Idempotent()`, `200`)
- `DELETE /api/v1/trainer/trainer_workout/workouts/:id` (`@Idempotent()`, `200`, `data: null`)

## 7. Authentication & RBAC
Protected by global JWT guard + `@Roles(UserRole.TRAINER)`. `assigned-members` and `POST /workouts/:id/assign` require an active `staff` row linked to `jwt.sub`.

## 8. Multi-Tenancy Isolation
Dual-layer: DB-per-tenant via `TenantDataSourceManagerService` + `gym_id` (and optional `branch_id`) + `deleted_at IS NULL` predicates on every SQL query.

## 9. DTO Validation & Input Sanitization
`class-validator` + `class-transformer` + `sanitizePlainText()` + `ValidationPipe(whitelist, forbidNonWhitelisted, transform)`. Calendar date validation rejects invalid dates and `endDate < startDate`.

## 10. Domain Rules & Metadata Mapping
`level` enum `'BEGINNER'|'INTERMEDIATE'|'ADVANCED'` mapped to Title Case (`'All Levels'` preserved via `plan_json.levelLabel`). `focus`, `goal`, `startDate`, `endDate`, `instructions`, `assignedMemberId`, and `workoutExercises` stored in `plan_json`.

## 11. Concurrency & Idempotency (Rule 103)
All 4 write endpoints enforce UUIDv4 `Idempotency-Key` stored durably in `TENANT_DB.idempotency_keys` with replay header `X-Cache: IDEMPOTENCY_HIT`.

## 12. Transactions, Outbox & Events (Rules 8A.1, 49, 50)
Single-DB `UnitOfWork` writes domain changes + `events_outbox` + redacted `audit_logs` atomically. Events: `TRAINER_WORKOUT_PLANS.WORKOUT.{CREATED,UPDATED,ASSIGNED,DELETED}`.

## 13. Pagination, Filtering & Sorting
Server-side `search`, `category`, allowlisted `sortBy` (`name|category|difficulty`), `sortDirection` (`asc|desc`), `PaginationMeta` via `buildPaginationMeta()`.

## 14. RAG Support (Rule 117)
Both `GET` routes support `?format=rag` (`text/markdown; charset=utf-8`) via local mapper without leaking internal IDs/PII.

## 15. Error Handling & Codes
Typed `HttpException` subclasses emitting canonical `ApiFailure` with `TRAINER_WORKOUT_PLANS.*` codes and `HttpStatus.*` enums. PG `23505` mapped to `409 Conflict`.

## 16. Localization (Rule 107)
Co-located `en` and `hi` JSON files for errors and messages.

## 17. Rule 75 Ceilings
All files strictly under Rule 75 ceilings (zero `ARCHITECTURE-EXCEPTION` needed).

## 18. Security & Privacy
No raw SQL leaks, no hardcoded credentials, no sibling imports, no raw PII in RAG/audit/outbox payloads. Assignment strictly validates every `memberId` belongs to trainer's `pt_assignments`.

## 19. Mock Scenarios & Harness
8-state canonical catalog (`ACTIVE`, `EMPTY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVER_500`, `TIMEOUT`) + standalone NestJS harness & seed fixture.

## 20. Known Contract Gaps & Conflicts
- `CONFIG_DRIFT`: `goal` DB `varchar(80)` holds truncated `focus` while exact `focus`/`goal` live in `plan_json`.
- `CONTRACT_CONFLICT`: DB `workout_plans_level_enum` lacks `'ALL_LEVELS'` (persisted as `'BEGINNER'` + `plan_json.levelLabel: 'All Levels'`).
- Resolved in v1.0.1: FE `url_config.ts` now owns strictly `/api/v1/trainer/trainer_workout/{workouts,assigned-members}` (sibling `EXERCISES`/`EXERCISE` & unused `BASE` removed from `url_config.ts`); FE `duration` aligned to DB `varchar(40)` (`max(40)` & `maxLength={40}`); FE MSW returns canonical `201`/`400 VALIDATION.DTO.FAILED` with `error` + `validationErrors[]`, `X-Cache: IDEMPOTENCY_HIT`, and `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`.

## 21. Portability & Host Requirements
Requires only `4/7` `@Global()` core contracts listed in `contracts/required-core-contracts.json`.

## 22. Verification Summary
- v1.0.1 (2026-12-29): Added `escapeLikePattern()` + `ESCAPE '\\'` on `ILIKE` search (Rule 92), `ERROR_CATEGORIES.*` on all 9 exceptions (Rule 64), Devanagari HI locales (Rule 107), and contract unit assertions.
- Read-only PostgreSQL probe confirmed `smart_gym_tenant_audit_disposable.workout_plans` (17/17 cols + `workout_plans_level_enum`) and `assigned_workout_plans` (10/10 cols) match all constraints; `smart_gym_tenant_demo.workout_plans` has 9 cols (missing drift migration `1766483280000`, untouched).
- Static type-check, ESLint, Jest unit/contract tests, SQL parity, encoding, and build verified locally; live Redis/browser runtime remains `DEFERRED_TO_HOST_RUNTIME`.
