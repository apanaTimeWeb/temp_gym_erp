# Forbidden Actions — `workout-plan-management`
1. Never mount `WorkoutPlanManagementModule` before `ExerciseLibraryModule` (`/workouts/:id` must not shadow `/workouts/exercises`).
2. Never import sibling business modules (`exercise-library`, `library-diet-plans`, `assigned-workout-plans`).
3. Never delete or strip `assigned-workout-plan.entity.ts` or migration `1766480400000`.
4. Never allow soft-deleting a workout plan that has active (`deleted_at IS NULL`) rows in `assigned_workout_plans` (`409 WORKOUTS.PLAN.IN_USE`).
5. Never skip `Idempotency-Key` or `gym_id` tenant scoping on mutations/reads, or expose internal `gymId`/`branchId` in wire DTOs.
6. Never introduce barrel `index.ts` files, `.forRoot()`, or `any`/`@ts-ignore`.
