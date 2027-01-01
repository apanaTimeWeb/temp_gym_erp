---
role: manager
domain: manager-workout-diet-library
submodule: library-diet-plans
api_base: /api/v1/manager/library/diet-plans
owned_table: TENANT_DB.diet_plans
preserved_entity: TENANT_DB.assigned_diet_plans
exec_ts_files: 20
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Manager Library Diet Plans — Backend Feature Spec (22 Sections)
## 1. Purpose
Manages gym-scoped nutrition/diet plan templates (`name`, `goal`, `calories`, `protein`, `carbs`, `fats`, `description`, `meals`, `isActive`) and trainer deletion-request queue flags (`deletionRequested`, `deletionReason`, `createdBy`).
## 2. 1:1 FE Pairing
Mirrors `frontend_manager/manager_workout_diet_library/library_diet_plans/` at `/api/v1/manager/library/diet-plans`. Overlapping `/api/v1/manager/library/exercises` calls are documented as `CONTRACT_CONFLICT` (§18/§19).
## 3. Architecture
4-tier `kebab-case`, depth = 1, prefixed folders, zero barrels (`EXEC_TS_COUNT=20`). Zero sibling imports.
## 4. Database Ownership (Rule 39A)
Owns `TENANT_DB.diet_plans` (`DietPlanEntity` + migrations `1766480460000`, `1766483280000`) and preserves `TENANT_DB.assigned_diet_plans` (`AssignedDietPlanEntity`) non-destructively. Does NOT own or write `TENANT_DB.exercises` (owned exclusively by sibling `exercise-library`).
## 5. Multi-Tenancy
Physical DB-per-tenant + logical `gym_id` + `deleted_at IS NULL` predicates across every query, lock, update, delete & assignment count check.
## 6. Endpoints
`GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id` under `/api/v1/manager/library/diet-plans`.
## 7. Auth & RBAC
JWT + `@Roles(UserRole.MANAGER)` + `@CurrentUser()` check.
## 8. Validation
`class-validator` trims, `goal` empty/`ALL` normalization, `deletionRequested` boolean query parsing, `toOptionalInt` preserving `null` clearing and `0` macros (`calories` `1..1_000_000`, macros `0..1_000_000`), `IsValidMealsConstraint` (`<=50` strings or allowlisted `DietMeal` objects).
## 9. Errors
Canonical `ApiResponse<T>` + typed `LIBRARY.DIET_PLAN.*` exceptions (`INVALID_ID`, `INVALID_VALUE`, `NOT_FOUND`, `DUPLICATE_TITLE`, `IN_USE`, `QUERY_FAILED`, `MUTATION_FAILED`).
## 10. Four-Way Enum Parity (Rule 95)
No DB enum column; `goal` is validated `varchar(60)` allowing all 5 FE presets (`Weight Loss`, `Muscle Gain`, `Maintenance`, `Endurance`, `Flexibility`) or custom goal strings `1..60`.
## 11. Money & Precision
N/A.
## 12. Business Invariants
Case-insensitive unique active plan title per gym (`UQ_diet_plans_gym_title_active` -> `409`). Soft-delete blocked with `409 LIBRARY.DIET_PLAN.IN_USE` when active `assigned_diet_plans` rows reference the plan. Setting `deletionRequested: false` automatically clears `deletionReason` to `null`. PG `23514` maps cleanly to `400 LIBRARY.DIET_PLAN.INVALID_VALUE`.
## 13. Concurrency & Idempotency (Rule 103)
`UnitOfWorkService` + `IdempotencyService` + `pessimistic_write` row lock across `POST`/`PATCH`/`DELETE`.
## 14. Events & Audit
Emits `LIBRARY.DIET_PLAN.{CREATED,UPDATED,DELETED}` + redacted `audit_logs`.
## 15. Caching (Rule 106)
Gym-scoped Redis list-version bump `onAfterCommit`.
## 16. Jobs & Integrations
None owned.
## 17. Rule 0I & Rule 75
20 executable TS files (`5–20` target); all Rule 75 ceilings PASS.
## 18. i18n (Rule 107)
Co-located `en` / `hi` JSON files (clean Roman Hindi matching Units 12–13 convention).
## 19. Universal RAG (Rule 117)
Both `GET` routes support `?format=rag`.
## 20. Migrations
`1766480460000` + `1766483280000` (`ADDITIVE / REVERSIBLE`, registry count `85`). Existing `CHK_diet_plans_cal_pos` preserved untouched.
## 21. Verification
Unit + contract Jest suites + 8-state scenarios + harness/seed. Live PG/Redis `DEFERRED_TO_HOST_RUNTIME`.
## 22. Known Gaps & Conflicts
- **`CONTRACT_CONFLICT` (`BLOCKED_BY_SUPPLIED_CONTRACT`):** FE `library_diet_plans` exercises tab calls `/api/v1/manager/library/exercises` overlapping sibling `exercise-library` (`/api/v1/manager/workouts/exercises`, Rule 39A owner of `TENANT_DB.exercises`) plus extra fields (`sets`, `reps`, `duration`, `description`, `videoUrl`, `isActive`). No duplicate exercise CRUD or sibling table write was created; requires owner decision (Option 1 Recommended: consolidate FE exercises tab onto `/api/v1/manager/workouts/exercises`).
- **`SOURCE_CONFLICT`:** FE `optionalNutrientSchema` allows `calories >= 0`, whereas DB `CHK_diet_plans_cal_pos` requires `calories_target IS NULL OR calories_target > 0`. Backend enforces `@Min(1)` on `calories` (macros `protein`/`carbs`/`fats` allow `0`).
- **`FRONTEND_CHANGE_REQUIRED` (2 items):** (1) FE `dietPlanSchema` omits `deletionRequested`, `deletionReason`, `createdBy` (Zod v3 strips extra keys until added); (2) FE `rejectDeletion` spreads `id` into `PATCH` body (rejected by `forbidNonWhitelisted`).
- **Runtime Deferred:** Live PG migration run (`1766483280000`), `information_schema` diff & PG/Redis race tests (`DEFERRED_TO_HOST_RUNTIME`).
