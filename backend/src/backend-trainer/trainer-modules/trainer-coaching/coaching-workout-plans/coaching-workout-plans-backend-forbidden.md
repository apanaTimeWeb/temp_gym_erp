# Forbidden Rules — `coaching-workout-plans`

1. **Rule 0A.2 / 38 (No Sibling Imports or Exercise Route Duplication):** NEVER import `coaching-exercise-management` or duplicate `/trainer/trainer_workout/exercises` routes inside this submodule.
2. **Rule 39A (No Duplicate DDL):** NEVER create competing entities or migrations for `workout_plans`, `assigned_workout_plans`, `staff`, `members`, or `pt_assignments`.
3. **Rule 39 / 16 (Mandatory Tenant & Assignment Scoping):** NEVER query `workout_plans` without `gym_id` + `deleted_at IS NULL`, and NEVER assign a plan to any member not verified in the trainer's `pt_assignments`.
4. **Rule 29 (No Hard Deletes):** NEVER execute physical `DELETE FROM "workout_plans"` — soft-delete via `deleted_at = now()` and preserve historical `assigned_workout_plans`.
5. **Rule 103 (Idempotency Required):** NEVER accept mutation requests without durable UUIDv4 `Idempotency-Key` enforcement via `IdempotencyService`.
6. **Rule 84 / 92 (No Barrels or Raw SQL Interpolation):** NEVER add `index.ts` re-exports or interpolate client `sortBy`/`search`/`category` directly into SQL strings.
