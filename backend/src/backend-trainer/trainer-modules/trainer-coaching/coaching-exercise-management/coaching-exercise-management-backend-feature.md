---
feature: trainer-coaching-exercise-management
owner_role: trainer
module_version: "1.0.0"
api_contract_source: frontend/src/app/frontend_trainer/trainer_coaching/coaching_exercise_management/config/trainer_coaching_exercise_management.url_config.ts
last_verified_date: "2026-12-28"
last_verified_commit: working-tree
documentation_status: VERIFIED_SOURCE_RUNTIME_DEFERRED
portability_score: "13/14 (live PG/Redis deferred)"
---

# Trainer Coaching Exercise Management — Backend Feature Specification

## 1. Scope & Non-Scope
Owns gym exercise library browsing, search, category/difficulty filtering, allowlisted sorting, pagination, create, update, and soft-delete for trainers strictly on `TENANT_DB.exercises`.
- **In Scope:** `GET/POST/PATCH/DELETE /api/v1/trainer/trainer_workout/exercises`, EN/HI locales, 8-state mocks, harness/seed, unit/contract specs.
- **Non-Scope:** Workout plans (`coaching-workout-plans`, Unit 7), diet library (`coaching-diet-library-and-assignments`, Unit 8), and duplicate DDL.

## 2. Sub-Module Directory & Component Inventory
`coaching-exercise-management.module.ts`, `AI_REPAIR_SCOPE.md`, `contracts/*`, `exercise-management-{constants,types,domain,exceptions,dto,mappers,repositories,services,controllers,locales,tests}/`.

## 3. Controller & Endpoint Inventory
See [exercise-management-backend-contract.md](./exercise-management-backend-contract.md).

## 4. Frozen API Contract
All 4 endpoints match FE `url_config.ts` verbatim; `DELETE` returns `data: null`; `GET` supports `?format=rag`.

## 5. UI-Required Fields Mapping (`Rule 82A`)
Matches FE `TrainerWorkoutExerciseSchema` (`id`, `name`, `category`, `muscleGroup`, `equipment`, `difficulty`, `instructions`, `isActive`).

## 6. Query & Mutation Flow / Key Sequences
- `GET`: `QueryController -> QueryService -> ReadRepository(TENANT_DB) -> Mapper -> ApiSuccess + PaginationMeta / RAG`.
- `POST/PATCH/DELETE`: `CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork -> WriteRepository -> outbox + audit`.

## 7. Permissions, RBAC & Tenant Isolation
`@Roles(UserRole.TRAINER)`; `gymId` strictly from `TenantContextService`.

## 8. Data & State Architecture
Reuses `TENANT_DB.exercises` (`1766480340000` + `1766483160000`, `UQ_exercises_gym_name_active`, `exercises_difficulty_enum`). Zero duplicate DDL.

## 9. Repository Layer & Query Methods
Concern-split: `TrainerExerciseReadRepository` (`findExercises`, `findById`, `existsByName`) and `TrainerExerciseWriteRepository` (`createExercise`, `updateExercise`, `softDeleteExercise`, `recordEventAndAudit`).

## 10. Caching Strategy & Redis Key Registry
No read-through `GET` cache. Mutations emit `X-Cache: IDEMPOTENCY_HIT` on replay.

## 11. Event Emitter & Consumer Registry
Emits `TRAINER_EXERCISES.EXERCISE.{CREATED,UPDATED,DELETED}`.

## 12. Background Jobs & Distributed Queue Tasks
None (`NOT_APPLICABLE`).

## 13. Concurrency, Locks & Idempotency Rules
`@Idempotent()` UUIDv4 backed by `TENANT_DB.idempotency_keys`; PG `23505` mapped cleanly to `409 TRAINER_EXERCISES.ITEM.DUPLICATE_NAME`.

## 14. Error & Exception Registry
`401 TRAINER_EXERCISES.AUTH.REQUIRED`, `404 TRAINER_EXERCISES.ITEM.NOT_FOUND`, `409 TRAINER_EXERCISES.ITEM.DUPLICATE_NAME`, `400 TRAINER_EXERCISES.FIELD.INVALID_DIFFICULTY`.

## 15. Security, PII & Audit Logging
`sanitizePlainText()` on all text fields; `audit_logs` tracks ID/name/fieldsChanged; zero PII.

## 16. Approved External & Infra Dependencies
`4/7` core slots: `TenantDataSourceManagerService`, `TenantContextService`, `UnitOfWorkService`, `IdempotencyService`. Zero sibling deps.

## 17. File Responsibility Map & Exceptions
All files strictly under Rule 75 ceilings (no `ARCHITECTURE-EXCEPTION`).

## 18. ADR & Known Contract Gaps
1. **Unstored optional FE fields (`CONTRACT_MISSING`):** `TENANT_DB.exercises` lacks `video_url`, `image_url`, `sets`, `reps`, `duration`, `description` columns.
2. **RESOLVED (2026-12-29) — Column length parity:** FE Zod schema, `maxLength`, and EN/HI `ERR_MUSCLE_MAX` aligned to DB `varchar(64)` (`category`, `muscle`, `muscleGroup[]`).
3. **Difficulty casing:** DB enum `BEGINNER|INTERMEDIATE|ADVANCED`; BE accepts both Title Case and UPPERCASE and returns FE Title Case (`Beginner|Intermediate|Advanced`).
4. **RESOLVED (2026-12-29) — FE MSW parity:** `/api/v1` prefix added, `422` replaced with `400 VALIDATION.DTO.FAILED` (`validationErrors[]`), `201 Created` on POST, `totalPages: 0` on empty results, `X-Cache: IDEMPOTENCY_HIT` replay header, and `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`.
5. **OPEN (host DB drift, untouched):** `smart_gym_tenant_demo.exercises` currently has 10 initial cols and lacks the later drift migration (`smart_gym_tenant_audit_disposable.exercises` has all 15 cols + `exercises_difficulty_enum`).

## 19. Rule Compliance Checklist
Complies with Rules `0A.1`, `0A.2`, `0E`, `0F`, `0G`, `0G-B`, `0H`, `0I`, `1–7`, `8A.1`, `8B`, `8C`, `9`, `10`, `12`, `14`, `15`, `17`, `18`, `19`, `26`, `28`, `29`, `30`, `36`, `37`, `38`, `39A`, `39B`, `44`, `46`, `48`, `49`, `50`, `56`, `57`, `62`, `64`, `69`, `70`, `75`, `76`, `78`, `79`, `80`, `82`, `82A`, `83`, `84`, `85`, `86`, `87`, `88`, `89`, `92`, `94`, `95`, `98`, `101`, `103`, `107`, `115`, `116`, `117`.

## 20. Standalone Run, Mock & Test Harness
Harness: `exercise-management-tests/harness/coaching-exercise-management.harness.ts`. Seed: `coaching-exercise-management.seed.ts`. 8-state mocks: `trainer-coaching-exercise-management-mock-scenarios.ts`. Run: `npx jest "src/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management"`.

## 21. Module Portability & 4-Step Host Integration Guide
Copy folder, ensure 4 global core providers, register 3 events in `EVENT_REGISTRY.TRAINER`, mount in `TrainerCoachingModule`.

## 22. Deliverables & Version History
- `1.0.1` (`2026-12-29`): Extended `PaginationQueryDto` (Rule 94), escaped `ILIKE` search wildcards with `ESCAPE '\\'` (Rule 92), attached `ERROR_CATEGORIES` on typed exceptions (Rule 64), converted HI locales to Devanagari Hindi (Rule 107), bounded `muscleGroup` DTO array (`@ArrayMaxSize(20)`, `@MaxLength(64)`), preserved `muscleGroups`-only PATCH in orchestrator, and added unit/contract regression tests.
- `1.0.0` (`2026-12-28`): Initial full implementation & verification (Unit 6/17 of `backend-trainer`). No Selenium/E2E (`EXPLICITLY_SKIPPED_BY_USER`). Live PG/Redis `DEFERRED_TO_HOST_RUNTIME`.
