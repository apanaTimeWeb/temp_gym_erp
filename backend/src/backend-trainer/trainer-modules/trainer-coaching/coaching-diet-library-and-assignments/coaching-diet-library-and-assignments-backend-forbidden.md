# Forbidden Rules — `coaching-diet-library-and-assignments`

1. **Rule 0A.2 / 38 (No Sibling Imports):** NEVER import `coaching-workout-plans`, `coaching-exercise-management`, or `trainer-members`.
2. **Rule 39A (No Duplicate DDL):** NEVER create competing entities or migrations for `diet_plans`, `assigned_diet_plans`, `staff`, `members`, or `pt_assignments`.
3. **Rule 39 / 16 (Mandatory Tenant & Assignment Scoping):** NEVER query `diet_plans` without `gym_id` + `deleted_at IS NULL`, and NEVER assign a diet plan to a member absent from the trainer's `pt_assignments`.
4. **Manager-Approval Workflow (No Direct Delete):** NEVER expose hard or direct soft `DELETE` on `diet_plans` for trainers — only `POST /request-deletion`.
5. **Rule 30 / 103 (Redacted Audit & Idempotency):** NEVER record raw deletion reason text in `audit_logs`/`events_outbox`, and NEVER bypass UUIDv4 `Idempotency-Key` on mutations.
6. **Rule 84 / 92 (No Barrels or SQL Interpolation):** NEVER add `index.ts` barrels or interpolate `sortBy`/`search`/`goal` into SQL strings.
