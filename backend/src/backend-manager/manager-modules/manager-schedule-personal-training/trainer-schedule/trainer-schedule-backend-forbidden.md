# Forbidden Actions — `trainer-schedule`

1. No sibling imports from `pt-assignments/` (Rule 0A.2).
2. No writes to `staff`, `branch_staff`, or `coaching_sessions` (Rule 39A).
3. No overlapping `ACTIVE` shift windows for same trainer + weekday (Gate 6.24).
4. No self-substitution (`substitute_staff_id === staff_id`).
5. No barrel files or `.forRoot()` (Rules 0E, 84).
