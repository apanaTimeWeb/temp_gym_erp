# AI_REPAIR_SCOPE — `exercise-library`
- **Role:** `manager` | **Domain:** `manager-workout-diet-library` | **Submodule:** `exercise-library`
- **Base API Path:** `/api/v1/manager/workouts/exercises`
- **Owned Table:** `TENANT_DB.exercises` (gym-scoped library, Rule 39A)
- **Core Dependency Slots:** `5 / 7`
- **Emitted Events:** `WORKOUTS.EXERCISE.CREATED`, `WORKOUTS.EXERCISE.UPDATED`, `WORKOUTS.EXERCISE.DELETED`
- **Forbidden Edits:** Sibling `workout-plan-management/`, `library-diet-plans/`, `assigned-workout-plans/`, `frontend/`.
