---
role: manager
domain: manager-workout-diet-library
submodule: assigned-workout-plans
api_base: /api/v1/manager/workout/assignments
read_tables:
  - TENANT_DB.assigned_workout_plans
  - TENANT_DB.members
  - TENANT_DB.workout_plans
exec_ts_files: 13
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Manager Assigned Workout Plans — Backend Feature Spec (22 Sections)
## 1. Purpose
Provides a read-only view of workout plans assigned to gym members (`id`, `memberName`, `planName`, `assignedBy`, `startDate`).
## 2. 1:1 FE Pairing
Mirrors `frontend_manager/manager_workout_diet_library/assigned_workout_plans/` at `GET /api/v1/manager/workout/assignments` (returns `data: ManagerWorkoutPlansAssignment[]` + `meta: PaginationMeta`). Sibling `GET /api/v1/manager/workouts` and `GET /api/v1/manager/workouts/exercises` are served by their owning siblings `workout-plan-management` and `exercise-library`.
## 3. Architecture
4-tier `kebab-case`, depth = 1, prefixed folders, zero barrels (`EXEC_TS_COUNT=13`). Strictly read-only; zero sibling imports.
## 4. Database Ownership (Rule 39A)
Owns ZERO DDL/entities (avoids duplicate DDL ownership). Executes authorized same-DB read-only parameterized `LEFT JOIN` across `assigned_workout_plans`, `members`, and `workout_plans`.
## 5. Multi-Tenancy
Physical DB-per-tenant (`TenantDataSourceManagerService`) + logical `gym_id = $1::uuid` and `deleted_at IS NULL` on base table AND every joined table.
## 6. Endpoints
`GET /api/v1/manager/workout/assignments?page=1&limit=100&search=&activeOnly=&format=json|rag`.
## 7. Auth & RBAC
JWT + `@Roles(UserRole.MANAGER)` + `@CurrentUser()` check.
## 8. Validation
`ManagerAssignedWorkoutPlansListQueryDto` extending `PaginationQueryDto` (`limit` default `100`, max `100`), trimmed `search` (`<=120`), strict boolean `activeOnly`.
## 9. Errors
Canonical `ApiResponse<T>` + typed `WORKOUTS.AUTH.UNAUTHENTICATED` (`401`) and `WORKOUTS.ASSIGNMENT.QUERY_FAILED` (`500`).
## 10. Four-Way Enum Parity (Rule 95)
No enum columns owned or queried.
## 11. Money & Precision
N/A.
## 12. Business Invariants
Preserves historical assignments via `LEFT JOIN` + `UNSPECIFIED` fallback when joined row is soft-deleted; default returns full history (`activeOnly=true` filters `end_date IS NULL OR end_date >= CURRENT_DATE`). `startDate` formatted strictly as civil `YYYY-MM-DD` (Rule 71).
## 13. Concurrency & Idempotency (Rule 103)
Read-only `GET` endpoint (Rule 103: never requires `Idempotency-Key`).
## 14. Events & Audit
Read-only submodule; emits zero durable events.
## 15. Caching (Rule 106)
No cache mutations owned.
## 16. Jobs & Integrations
None owned.
## 17. Rule 0I & Rule 75
13 executable TS files (`5–20` target); all Rule 75 ceilings PASS.
## 18. i18n (Rule 107)
Co-located `en` / `hi` JSON files (clean Roman Hindi matching Units 12–14).
## 19. Universal RAG (Rule 117)
Supports `?format=rag` via local `mapAssignedWorkoutPlansToRag` (zero PII phone/email fields).
## 20. Migrations
None owned (`assigned_workout_plans` DDL owned by `workout-plan-management`).
## 21. Verification
Unit + contract Jest suites + 8-state scenarios + harness/seed. Live PG SQL execution `DEFERRED_TO_HOST_RUNTIME`.
## 22. Known Gaps & `CONTRACT_MISSING`
- **`CONTRACT_MISSING`:** `TENANT_DB.assigned_workout_plans` currently has no `assigned_by_id` / `assigned_by_name` column (entity/DDL owned by `workout-plan-management`), so `assignedBy` maps honestly to `'UNSPECIFIED'` (zero fake trainer names). Owner recommendation: add `assigned_by_id` FK -> `staff.id` + `IDX_asg_wp_gym_start_date` inside `workout-plan-management` when write flows are introduced.
- **Runtime Deferred:** Live PG `LEFT JOIN` execution & `information_schema` diff (`DEFERRED_TO_HOST_RUNTIME`).
