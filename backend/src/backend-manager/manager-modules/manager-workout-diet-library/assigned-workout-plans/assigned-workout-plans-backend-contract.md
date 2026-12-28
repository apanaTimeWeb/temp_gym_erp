# Frozen API & Event Contract — `assigned-workout-plans`
- `GET /api/v1/manager/workout/assignments?page=1&limit=100&search=&activeOnly=true|false&format=json|rag` -> `data: AssignedWorkoutPlanWire[]` + `meta: PaginationMeta`
  - Element shape: `{ id: string, memberName: string, planName: string, assignedBy: string, startDate: 'YYYY-MM-DD' }`
- Events: none (read-only).
- `CONTRACT_MISSING`: `assignedBy` returns `'UNSPECIFIED'` until owner `workout-plan-management` adds `assigned_by_id` to `TENANT_DB.assigned_workout_plans`.
