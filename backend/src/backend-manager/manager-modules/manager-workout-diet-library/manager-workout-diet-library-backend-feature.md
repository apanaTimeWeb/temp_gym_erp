# Manager Workout & Diet Library — Domain Overview
Pure Tier 3 domain aggregator (`manager-workout-diet-library.module.ts`).
## Mounted Submodules
- `exercise-library` (`/api/v1/manager/workouts/exercises`) — **SOURCE_COMPLETE_LOCAL_TREE_VERIFIED**
- `workout-plan-management` (`/api/v1/manager/workouts`) — **SOURCE_COMPLETE_LOCAL_TREE_VERIFIED** (mounted AFTER `exercise-library`)
- `library-diet-plans` (`/api/v1/manager/library/diet-plans`) — **SOURCE_COMPLETE_LOCAL_TREE_VERIFIED** (overlapping `/api/v1/manager/library/exercises` flagged as `CONTRACT_CONFLICT`)
- `assigned-workout-plans` (`/api/v1/manager/workout/assignments`) — **SOURCE_COMPLETE_LOCAL_TREE_VERIFIED** (read-only same-DB `LEFT JOIN`)
## Unmounted Sibling Submodules
- None (all 4 submodules inside `manager-workout-diet-library` are mounted).
