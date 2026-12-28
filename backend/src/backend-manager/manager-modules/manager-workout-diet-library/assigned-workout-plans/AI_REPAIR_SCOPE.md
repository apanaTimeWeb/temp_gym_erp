# AI Repair Scope — `assigned-workout-plans`
- **Role:** `manager` | **Domain:** `manager-workout-diet-library` | **Submodule:** `assigned-workout-plans`
- **Writable Scope:** `src/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/**`
- **Shared Host Wiring Only:** `manager-workout-diet-library.module.ts`
- **Read-Only Same-DB Tables:** `TENANT_DB.assigned_workout_plans` (entity/DDL owned by `workout-plan-management`), `TENANT_DB.members` (owned by `admin-members/members-directory`), `TENANT_DB.workout_plans` (owned by `workout-plan-management`)
- **API Base:** `/api/v1/manager/workout/assignments` (singular `workout` — exact 1:1 FE match)
- **Rule 0I Exec TS Count:** `13` (5–20 target; zero barrels, zero sibling imports, read-only)
