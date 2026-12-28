# Forbidden Rules — `coaching-individual-progress`

1. **Rule 53 (Encrypted Medical Notes):** NEVER store plaintext `notes` in `member_progress_logs.medical_notes_encrypted`, `idempotency_keys`, `audit_logs`, `events_outbox`, or RAG markdown.
2. **Rule 39A (Preserve Existing DDL):** NEVER rewrite or duplicate `1766480580000-TrainerProgress-CreateProgressLogsTable.ts` or `member-progress-log.entity.ts`.
3. **Rule 0A.2 / 38 (No Sibling Imports):** NEVER import `coaching-progress-comparison`, `coaching-sessions`, or `trainer-members`.
4. **Rule 39 / 16 (Mandatory Tenant & PT Scope):** NEVER read or write progress entries for any member not verified in the trainer's `pt_assignments`.
5. **Rule 29 (No Hard Deletes):** NEVER execute physical `DELETE FROM "member_progress_logs"` — soft-delete via `deleted_at = now()`.
6. **Rule 103 / 84 (Idempotency & No Barrels):** NEVER bypass UUIDv4 `Idempotency-Key` on mutations or add `index.ts` re-export barrels.
