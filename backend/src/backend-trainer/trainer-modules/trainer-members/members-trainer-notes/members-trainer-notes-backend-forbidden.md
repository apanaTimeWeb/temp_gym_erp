# Trainer Members Notes — Forbidden Patterns (`Rule 78`)

1. **No Hard Delete on `trainer_notes`** (`Rule 29`): Always soft-delete via `deleted_at = now()`; never execute `DELETE FROM "trainer_notes"`.
2. **No Cross-Trainer or Unassigned Member Note Access** (`Rule 0G`, `Rule 83`): Every read/update/soft-delete must bind `gym_id`, `member_id`, `trainer_staff_id = staff.id`, `deleted_at IS NULL`, and verify `pt_assignments` ownership.
3. **No Raw Note Body in `audit_logs` or `events_outbox`** (`Rule 14`, `Rule 30`): Record `{ noteId, memberId }` / `{ updated: true }` / `{ deleted: true }` only.
4. **No Module Registration Ordering Regression** (`Rule 26`): `MembersTrainerNotesModule` MUST remain imported before `MembersDirectoryAndProfileModule` in `TrainerMembersModule` so static `notes-members` never hits `:id`.
5. **No Duplicate Entity/Migration or Sibling Imports** (`Rule 0A.2`, `Rule 39A`): Preserve existing `trainer-note.entity.ts` + `1766480640000`; never import `members-directory-and-profile`.
