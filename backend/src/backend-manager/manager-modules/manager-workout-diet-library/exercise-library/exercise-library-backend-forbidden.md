# Forbidden Actions — `exercise-library`
1. No sibling imports from `workout-plan-management/`, `library-diet-plans/`, or `assigned-workout-plans/`.
2. Never remove legacy `muscle_group` column while adding `muscle_groups` jsonb.
3. No silent empty array fallback on DB failures.
4. No barrel files or `.forRoot()`.
5. No duplicate active exercise names per gym (`UQ_exercises_gym_name_active`).
