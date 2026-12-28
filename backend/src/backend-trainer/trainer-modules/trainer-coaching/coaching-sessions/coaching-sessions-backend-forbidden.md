# Forbidden Rules — `coaching-sessions`

1. **Rule 0A.2 / 38 (No Sibling Imports or Sibling Writes):** NEVER mutate `TENANT_DB.pt_assignments` directly from this submodule; emit `TRAINER_SESSIONS.SESSION.COMPLETED` via outbox instead.
2. **Rule 39A (Preserve Existing DDL):** NEVER rewrite or duplicate `1766480520000-TrainerCoachingSessions-CreateSessionsTable.ts` or `coaching-session.entity.ts`.
3. **Rule 39 / 16 (Mandatory Tenant & Trainer Scope):** NEVER query/update/cancel `coaching_sessions` without `gym_id` + `trainer_staff_id` + `deleted_at IS NULL`.
4. **Rule 29 (No Hard Deletes):** NEVER execute physical `DELETE FROM "coaching_sessions"` — soft-cancel with `status = 'CANCELLED'` and `deleted_at = now()`.
5. **Anti-Fake Data (Gate 1 #03):** NEVER return hardcoded booking requests or fake success on `accept`/`decline` while no `booking_requests` table exists.
6. **Rule 103 / 84 (Idempotency & No Barrels):** NEVER bypass UUIDv4 `Idempotency-Key` on mutations or add `index.ts` re-export barrels.
