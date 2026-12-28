# Forbidden Actions — `library-diet-plans`
1. Never write directly to or duplicate DDL/entity ownership of sibling `TENANT_DB.exercises` (owned by `exercise-library`, Rule 39A).
2. Never import sibling business modules (`exercise-library`, `workout-plan-management`, `assigned-workout-plans`).
3. Never delete or strip `assigned-diet-plan.entity.ts` or migration `1766480460000` (or weaken `CHK_diet_plans_cal_pos`).
4. Never allow soft-deleting a diet plan with active (`deleted_at IS NULL`) rows in `assigned_diet_plans` (`409 LIBRARY.DIET_PLAN.IN_USE`).
5. Never skip `Idempotency-Key` or `gym_id` tenant scoping, never allow `id` mass assignment in `PATCH` body, and never expose internal `gymId`/`branchId` or `null` optional keys in wire DTOs.
6. Never introduce barrel `index.ts` files, `.forRoot()`, or `any`/`@ts-ignore`.
