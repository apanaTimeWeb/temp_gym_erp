---
role: manager
domain: manager-workout-diet-library
submodule: exercise-library
api_base: /api/v1/manager/workouts/exercises
owned_table: TENANT_DB.exercises
exec_ts_files: 19
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Manager Exercise Library — Backend Feature Spec (22 Sections)
## 1. Purpose
Manages gym-scoped exercise catalog entries (`name`, `muscleGroup[]`, `equipment`, `difficulty`, `category`, `instructions`).
## 2. 1:1 FE Pairing
Mirrors `frontend_manager/manager_workout_diet_library/exercise_library/` at `/api/v1/manager/workouts/exercises`.
## 3. Architecture
4-tier `kebab-case`, depth = 1, prefixed folders, zero barrels (`EXEC_TS_COUNT=19`).
## 4. Database Ownership (Rule 39A)
Owns `TENANT_DB.exercises` (`ExerciseEntity` + migrations `1766480340000`, `1766483160000`).
## 5. Multi-Tenancy
Physical DB-per-tenant + logical `gym_id` + `deleted_at IS NULL` predicates.
## 6. Endpoints
`GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id` under `/api/v1/manager/workouts/exercises`.
## 7. Auth & RBAC
JWT + `@Roles(UserRole.MANAGER)`.
## 8. Validation
`class-validator` trims, array bounds (`<= 10`), `ExerciseDifficulty` enum, length limits.
## 9. Errors
Canonical `ApiResponse<T>` + typed `WORKOUTS.EXERCISE.*` exceptions.
## 10. Four-Way Enum Parity (Rule 95)
`exercises_difficulty_enum`: `BEGINNER | INTERMEDIATE | ADVANCED`.
## 11. Money & Precision
N/A.
## 12. Business Invariants
Case-insensitive unique active exercise name per gym (`UQ_exercises_gym_name_active` -> `409`). Backward-compatible fallback to `muscle_group` when `muscle_groups` is empty.
## 13. Concurrency & Idempotency (Rule 103)
`UnitOfWorkService` + `IdempotencyService` across `POST`/`PATCH`/`DELETE`.
## 14. Events & Audit
Emits `WORKOUTS.EXERCISE.{CREATED,UPDATED,DELETED}` + redacted `audit_logs`.
## 15. Caching (Rule 106)
Gym-scoped Redis list-version bump `onAfterCommit`.
## 16. Jobs & Integrations
None owned.
## 17. Rule 0I & Rule 75
19 executable TS files (`5–20` target); all Rule 75 ceilings PASS.
## 18. i18n (Rule 107)
Co-located `en` / `hi` JSON files.
## 19. Universal RAG (Rule 117)
Both `GET` routes support `?format=rag`.
## 20. Migrations
`1766480340000` + `1766483160000` (`ADDITIVE / REVERSIBLE`, registry count `83`).
## 21. Verification
Unit + contract Jest suites + 8-state scenarios + harness/seed. Live PG/Redis `DEFERRED_TO_HOST_RUNTIME`.
## 22. Known Gaps
Live PG migration run (`1766483160000`), `information_schema` diff & PG/Redis race tests remain `DEFERRED_TO_HOST_RUNTIME`.
