# Forbidden Actions — `assigned-workout-plans`
1. Never add write endpoints (`POST`/`PATCH`/`DELETE`) or mutate `assigned_workout_plans`, `workout_plans`, `exercises`, or `members` from this read-only submodule.
2. Never duplicate `AssignedWorkoutPlanEntity` or its migration DDL here (owned by `workout-plan-management`, Rule 39A).
3. Never import sibling business modules (`exercise-library`, `workout-plan-management`, `library-diet-plans`).
4. Never fabricate fake trainer names for `assignedBy` while `assigned_by_id` is absent from `TENANT_DB.assigned_workout_plans`.
5. Never omit `gym_id` / `deleted_at IS NULL` tenant predicates on base table or joined tables, or leak `memberId`/`gymId`/`branchId`/phone/email PII.
6. Never introduce barrel `index.ts` files, `.forRoot()`, or `any`/`@ts-ignore`.
