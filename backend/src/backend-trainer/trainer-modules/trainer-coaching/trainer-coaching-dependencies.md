# Trainer Coaching — Dependencies Map (`Rule 49`)

- `coaching-exercise-management` reuses `TENANT_DB.exercises` (owner: `backend-manager/exercise-library`). Emits `TRAINER_EXERCISES.EXERCISE.{CREATED,UPDATED,DELETED}`.
- `coaching-workout-plans` reuses `TENANT_DB.workout_plans` and `TENANT_DB.assigned_workout_plans` (owner: `backend-manager/workout-plan-management`) plus `staff`, `members`, `pt_assignments`. Emits `TRAINER_WORKOUT_PLANS.WORKOUT.{CREATED,UPDATED,ASSIGNED,DELETED}`.
- `coaching-diet-library-and-assignments` reuses `TENANT_DB.diet_plans` and `TENANT_DB.assigned_diet_plans` (owner: `backend-manager/library-diet-plans`) plus `staff`, `members`, `pt_assignments`. Emits `TRAINER_DIET_PLANS.DIET.{CREATED,UPDATED,DELETION_REQUESTED,ASSIGNED}`.
- `coaching-sessions` owns `TENANT_DB.coaching_sessions` (`1766480520000`) and reads `staff`, `members`, `pt_assignments`. Emits `TRAINER_SESSIONS.SESSION.{CREATED,UPDATED,CANCELLED,COMPLETED,NO_SHOW}`.
- `coaching-individual-progress` owns `TENANT_DB.member_progress_logs` (`1766480580000`) with AES-256-GCM encrypted notes and reads `staff`, `members`, `pt_assignments`. Emits `TRAINER_PROGRESS.ENTRY.{CREATED,UPDATED,DELETED}`.
- `coaching-progress-comparison` is read-only over non-sensitive `TENANT_DB.member_progress_logs` columns (`medical_notes_encrypted` never selected) + `staff`, `members`, `pt_assignments`. Emits no events.
- Sibling module imports: `NONE`.
