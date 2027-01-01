# AI Repair Scope — `library-diet-plans`
- **Role:** `manager` | **Domain:** `manager-workout-diet-library` | **Submodule:** `library-diet-plans`
- **Writable Scope:** `src/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/**`
- **Shared Host Wiring Only:** `manager-workout-diet-library.module.ts`, `src/core/event-registry.constants.ts`, `src/database/tenant-runtime-migrations.registry.ts`
- **Owned Tables:** `TENANT_DB.diet_plans`, `TENANT_DB.assigned_diet_plans` (preserved non-destructively)
- **API Base:** `/api/v1/manager/library/diet-plans`
- **Unresolved `CONTRACT_CONFLICT`:** FE `library_diet_plans` exercises tab calls `/api/v1/manager/library/exercises` overlapping sibling `exercise-library` (`/api/v1/manager/workouts/exercises`, single owner of `TENANT_DB.exercises` per Rule 39A). No duplicate exercise CRUD or sibling table write created.
- **Rule 0I Exec TS Count:** `20` (5–20 target; zero barrels, zero sibling imports)
