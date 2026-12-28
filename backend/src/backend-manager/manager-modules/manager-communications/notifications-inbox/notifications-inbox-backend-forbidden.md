# Notifications Inbox — Forbidden Patterns

1. **NO duplicate DDL for `notifications` (Rule 39A):** Keep entity/migrations singly owned by `admin-communication/communication-notifications-center`.
2. **NO hard delete (Rule 111):** `DELETE /:id` must always soft-delete (`SET deleted_at = now()`).
3. **NO missing `recipient_user_id` predicate (Rule 14/IDOR):** Never read, mark read, or delete notifications belonging to another user or branch.
4. **NO overwriting existing `read_at` timestamp:** Preserve initial `read_at` via `COALESCE("read_at", now())`.
5. **NO `:id/read` declared before `read-all`:** Prevents Express/Nest route shadowing.
6. **NO barrel `index.ts` or `.forRoot()` calls (Rules 0E, 84).**
