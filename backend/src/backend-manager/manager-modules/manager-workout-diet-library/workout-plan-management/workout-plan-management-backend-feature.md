---
role: manager
domain: manager-workout-diet-library
submodule: workout-plan-management
api_base: /api/v1/manager/workouts
owned_table: TENANT_DB.workout_plans
preserved_entity: TENANT_DB.assigned_workout_plans
exec_ts_files: 20
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Manager Workout Plan Management — Backend Feature Spec (22 Sections)
## 1. Purpose
Manages gym-scoped workout plan templates (`name`, `level`, `days`, `exercises`, `focus`, `duration`, `tags`, `isActive`).
## 2. 1:1 FE Pairing
Mirrors `frontend_manager/manager_workout_diet_library/workout_plan_management/` at `/api/v1/manager/workouts`.
## 3. Architecture
4-tier `kebab-case`, depth = 1, prefixed folders, zero barrels (`EXEC_TS_COUNT=20`). Mounted AFTER `ExerciseLibraryModule` so `/manager/workouts/exercises` wins over `/manager/workouts/:id`.
## 4. Database Ownership (Rule 39A)
Owns `TENANT_DB.workout_plans` (`WorkoutPlanEntity` + migrations `1766480400000`, `1766483220000`). Preserves `AssignedWorkoutPlanEntity` (`TENANT_DB.assigned_workout_plans`) non-destructively inside the same directory; `/api/v1/manager/workout/assignments` HTTP routes remain owned by sibling `assigned-workout-plans`.
## 5. Multi-Tenancy
Physical DB-per-tenant + logical `gym_id` + `deleted_at IS NULL` predicates.
## 6. Endpoints
`GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id` under `/api/v1/manager/workouts`.
## 7. Auth & RBAC
JWT + `@Roles(UserRole.MANAGER)`.
## 8. Validation
`class-validator` trims, `WorkoutPlanLevel` enum, scalar day count (`1..365`) OR structured `WorkoutDay[]` validator (`IsValidWorkoutDaysConstraint`), `exercises` (`1..500`), tag bounds (`<=20`, each `1..40`).
## 9. Errors
Canonical `ApiResponse<T>` + typed `WORKOUTS.PLAN.*` exceptions (`INVALID_ID`, `NOT_FOUND`, `DUPLICATE_TITLE`, `IN_USE`, `QUERY_FAILED`, `MUTATION_FAILED`).
## 10. Four-Way Enum Parity (Rule 95)
`workout_plans_level_enum`: `BEGINNER | INTERMEDIATE | ADVANCED`.
## 11. Money & Precision
N/A.
## 12. Business Invariants
Case-insensitive unique active plan title per gym (`UQ_workout_plans_gym_title_active` -> `409`). Soft-delete blocked with `409 WORKOUTS.PLAN.IN_USE` when active `assigned_workout_plans` rows reference the plan.
## 13. Concurrency & Idempotency (Rule 103)
`UnitOfWorkService` + `IdempotencyService` + `pessimistic_write` row lock across `POST`/`PATCH`/`DELETE`.
## 14. Events & Audit
Emits `WORKOUTS.PLAN.{CREATED,UPDATED,DELETED}` + redacted `audit_logs`.
## 15. Caching (Rule 106)
Gym-scoped Redis list-version bump `onAfterCommit`.
## 16. Jobs & Integrations
None owned.
## 17. Rule 0I & Rule 75
20 executable TS files (`5–20` target); all Rule 75 ceilings PASS.
## 18. i18n (Rule 107)
Co-located `en` / `hi` JSON files (clean Roman Hindi pending Devanagari host localization if requested).
## 19. Universal RAG (Rule 117)
Both `GET` routes support `?format=rag`.
## 20. Migrations
`1766480400000` + `1766483220000` (`ADDITIVE / REVERSIBLE`, registry count `84`).
## 21. Verification
Unit + contract Jest suites + 8-state scenarios + harness/seed. Live PG/Redis `DEFERRED_TO_HOST_RUNTIME`.
## 22. Known Gaps
Live PG migration run (`1766483220000`), `information_schema` diff & PG/Redis race tests remain `DEFERRED_TO_HOST_RUNTIME`.
