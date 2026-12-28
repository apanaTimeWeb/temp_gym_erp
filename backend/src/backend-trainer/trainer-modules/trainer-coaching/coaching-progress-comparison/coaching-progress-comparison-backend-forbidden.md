# Forbidden Rules — `coaching-progress-comparison`

1. **Rule 53 (Never Select Encrypted Medical Notes):** NEVER include `medical_notes_encrypted` in comparison SQL projections or responses.
2. **Rule 0A.2 / 38 (No Route Collision or Sibling Imports):** NEVER import `coaching-individual-progress` or re-register `/trainer/trainer_progress_tracking/*`.
3. **Rule 39A (No Duplicate DDL):** NEVER create entities or migrations for `member_progress_logs`.
4. **Rule 39 / 16 (Mandatory Assignment Check):** NEVER return snapshots for any member not verified in the trainer's `pt_assignments` (`403` atomic denial).
5. **Rule 84 (No Barrels):** NEVER add `index.ts` re-export barrels.
