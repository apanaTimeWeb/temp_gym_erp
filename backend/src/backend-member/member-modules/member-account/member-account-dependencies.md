# Domain Dependencies — `member-account`

- Reads authorized same-DB tenant tables: `members`, `branches`, `member_subscriptions`, `membership_plans`, `attendance_records`, `notifications`, `coaching_sessions`, `pt_assignments`, `staff`, `assigned_diet_plans`, `diet_plans`, `assigned_workout_plans`, `workout_plans`, `payments`.
- Writes only scoped member profile fields (`members`), daily QR attendance (`attendance_records`), `audit_logs`, and `events_outbox`.
- Zero sibling module imports.
