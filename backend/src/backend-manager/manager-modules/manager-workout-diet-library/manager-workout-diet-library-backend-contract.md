# Domain Contract — `manager-workout-diet-library`
- `exercise-library`: `/api/v1/manager/workouts/exercises`
- `workout-plan-management`: `/api/v1/manager/workouts`
- `library-diet-plans`: `/api/v1/manager/library/diet-plans` (`CONTRACT_CONFLICT`: FE `/api/v1/manager/library/exercises` overlaps `exercise-library`)
- `assigned-workout-plans`: `GET /api/v1/manager/workout/assignments` (read-only; `assignedBy: 'UNSPECIFIED'` until owner adds column)
Events: `WORKOUTS.EXERCISE.{CREATED,UPDATED,DELETED}`, `WORKOUTS.PLAN.{CREATED,UPDATED,DELETED}`, `LIBRARY.DIET_PLAN.{CREATED,UPDATED,DELETED}`.
