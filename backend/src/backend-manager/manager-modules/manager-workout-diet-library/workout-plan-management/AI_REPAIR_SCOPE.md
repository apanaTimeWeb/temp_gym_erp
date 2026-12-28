# AI Repair Scope — `workout-plan-management`
- **Role:** `manager` | **Domain:** `manager-workout-diet-library` | **Submodule:** `workout-plan-management`
- **Writable Scope:** `src/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/**`
- **Shared Host Wiring Only:** `manager-workout-diet-library.module.ts`, `src/core/event-registry.constants.ts`, `src/database/tenant-runtime-migrations.registry.ts`
- **Owned Tables:** `TENANT_DB.workout_plans` (+ preserved `TENANT_DB.assigned_workout_plans` entity/DDL)
- **API Base:** `/api/v1/manager/workouts` (mounted AFTER `ExerciseLibraryModule` so `/exercises` wins over `/:id`)
- **Rule 0I Exec TS Count:** `20` (5–20 target; zero barrels, zero sibling imports)
