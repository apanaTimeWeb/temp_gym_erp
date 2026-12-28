# Frozen API & Event Contract — `library-diet-plans`
- `GET /api/v1/manager/library/diet-plans?search=&goal=&deletionRequested=true|false&page=1&limit=10&format=json|rag` -> `{ dietPlans: DietPlanWire[], total: number }` + `meta: PaginationMeta`
- `GET /api/v1/manager/library/diet-plans/:id?format=json|rag` -> `DietPlanWire`
- `POST /api/v1/manager/library/diet-plans` (`Idempotency-Key`) -> `201 DietPlanWire`
- `PATCH /api/v1/manager/library/diet-plans/:id` (`Idempotency-Key`) -> `200 DietPlanWire` (`deletionRequested: false` clears `deletionReason`)
- `DELETE /api/v1/manager/library/diet-plans/:id` (`Idempotency-Key`) -> `200 { id: string }` (`409 LIBRARY.DIET_PLAN.IN_USE` if actively assigned)
- Events: `LIBRARY.DIET_PLAN.CREATED`, `LIBRARY.DIET_PLAN.UPDATED`, `LIBRARY.DIET_PLAN.DELETED`
- Unresolved `CONTRACT_CONFLICT`: `/api/v1/manager/library/exercises` overlaps canonical sibling `/api/v1/manager/workouts/exercises` (not duplicated here per Rule 39A).
