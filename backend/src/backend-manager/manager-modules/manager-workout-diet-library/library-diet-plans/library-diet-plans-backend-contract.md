# Frozen API & Event Contract — `library-diet-plans`
- `GET /api/v1/manager/library/diet-plans?search=&goal=&deletionRequested=true|false&page=1&limit=10&format=json|rag` -> `{ dietPlans: DietPlanWire[], total: number }` + `meta: PaginationMeta`
- `GET /api/v1/manager/library/diet-plans/:id?format=json|rag` -> `DietPlanWire`
- `POST /api/v1/manager/library/diet-plans` (`Idempotency-Key`) -> `201 DietPlanWire`
- `PATCH /api/v1/manager/library/diet-plans/:id` (`Idempotency-Key`) -> `200 DietPlanWire` (`deletionRequested: false` clears `deletionReason`)
- `DELETE /api/v1/manager/library/diet-plans/:id` (`Idempotency-Key`) -> `200 { id: string }` (`409 LIBRARY.DIET_PLAN.IN_USE` if actively assigned)
- Events: `LIBRARY.DIET_PLAN.CREATED`, `LIBRARY.DIET_PLAN.UPDATED`, `LIBRARY.DIET_PLAN.DELETED`
- Resolved `CONTRACT_CONFLICT` (`BUG-0223`, Rule 39A): duplicate `Exercises` tab & dead `/api/v1/manager/library/exercises` calls were removed from `#30` FE per owner approval; `#30` links directly to canonical sibling `#29` (`/frontend_manager/manager_workout_diet_library/exercise_library` -> `/api/v1/manager/workouts/exercises`).
