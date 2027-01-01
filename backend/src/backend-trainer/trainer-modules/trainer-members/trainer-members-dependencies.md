# Trainer Members — Dependencies Map (`Rule 49`)

- `members-directory-and-profile` reads/references `TENANT_DB` tables owned by `backend-admin` (`members`, `branches`, `staff`, `membership_plans`, `attendance_records`, `member_blacklist_entries`), `backend-manager` (`member_subscriptions`, `pt_assignments`, `pt_packages`, `diet_plans`, `assigned_diet_plans`, `workout_plans`, `assigned_workout_plans`), and `trainer-coaching`/`trainer-members` (`member_progress_logs`, `trainer_notes`). Zero competing DDL.
- `members-trainer-notes` owns `TENANT_DB.trainer_notes` (`1766480640000`) and reads `staff`, `members`, `pt_assignments`. Emits `TRAINER_NOTES.NOTE.{UPDATED,DELETED}`.
- Emitted Events (all `trainer-members`): `TRAINER_MEMBERS.MEMBER.UPDATED`, `TRAINER_MEMBERS.DIET.ASSIGNED`, `TRAINER_MEMBERS.WORKOUT.ASSIGNED`, `TRAINER_MEMBERS.NOTE.CREATED`, `TRAINER_MEMBERS.BROADCAST.REQUESTED`, `TRAINER_NOTES.NOTE.UPDATED`, `TRAINER_NOTES.NOTE.DELETED`.
- Sibling module imports: `NONE`.
