# Trainer Members Directory & Profile — Forbidden Patterns (`Rule 78`)

1. **No Unassigned Member Access** (`Rule 0G`, `Rule 83`): Every member read/update/note/attendance/progress query must scope strictly through `EXISTS (SELECT 1 FROM "pt_assignments" ... WHERE trainer_staff_id = $3::uuid AND gym_id = $1::uuid AND deleted_at IS NULL)`. Never expose arbitrary gym members to a trainer.
2. **No Duplicate DDL or Sibling Entity Imports** (`Rule 0A.2`, `Rule 39A`): `members`, `member_subscriptions`, `membership_plans`, `pt_assignments`, `diet_plans`, `workout_plans`, `attendance_records`, `member_progress_logs`, and `trainer_notes` are owned by their authoritative submodules. Never import `members-trainer-notes` or create duplicate entities/migrations here.
3. **No Financial, Status, or Blacklist Mass Assignment** (`Rule 10`, `Rule 37`, `Rule 83`): `UpdateTrainerMemberDto` must never allow trainers to mutate `cached_due_minor`, `cached_paid_minor`, `status`, `isBlacklisted`, `planId`, or `gymId`.
4. **No Exposure of `aadhaar_encrypted` or `medical_notes_encrypted`** (`Rule 35`, `Rule 53`, `Rule 117`): Never select or serialize Aadhaar ciphertext or encrypted medical notes in list/detail/progress/RAG responses.
5. **No Raw Note Body or Broadcast Message in `audit_logs`** (`Rule 14`, `Rule 30`): Record metadata (`noteId`, `memberId`, `audience`, `channel`, `recipientCount`, `fieldsChanged`) only.
6. **No Dynamic SQL Sort Interpolation** (`Rule 92`): `sortBy` must resolve exclusively through `SORT_COLUMN_ALLOWLIST`.
