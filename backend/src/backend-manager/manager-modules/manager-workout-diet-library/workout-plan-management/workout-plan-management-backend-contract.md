# Frozen API & Event Contract — `workout-plan-management`
- `GET /api/v1/manager/workouts?search=&level=ALL|BEGINNER|INTERMEDIATE|ADVANCED&page=1&limit=10&format=json|rag` -> `{ workouts: WorkoutWire[], total: number }` + `meta: PaginationMeta`
- `GET /api/v1/manager/workouts/:id?format=json|rag` -> `WorkoutWire`
- `POST /api/v1/manager/workouts` (`Idempotency-Key`) -> `201 WorkoutWire`
- `PATCH /api/v1/manager/workouts/:id` (`Idempotency-Key`) -> `200 WorkoutWire`
- `DELETE /api/v1/manager/workouts/:id` (`Idempotency-Key`) -> `200 { id: string }` (`409 WORKOUTS.PLAN.IN_USE` if actively assigned)
- Events: `WORKOUTS.PLAN.CREATED`, `WORKOUTS.PLAN.UPDATED`, `WORKOUTS.PLAN.DELETED`
- Enum (`workout_plans_level_enum`): `BEGINNER | INTERMEDIATE | ADVANCED`
