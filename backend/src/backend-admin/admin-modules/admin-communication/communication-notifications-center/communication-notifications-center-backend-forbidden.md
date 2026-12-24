# Communication Notifications Center — Forbidden Patterns & Non-Negotiable Guards

- Do NOT read or update another user's notifications (`recipient_user_id = actor.userId` mandatory on every query/lock/update).
- Do NOT register `:id/read` before static `read-all` in `CommandController`.
- Do NOT bypass `Idempotency-Key` UUIDv4 on PATCH routes (Rule 103).
- Do NOT overwrite an existing `read_at` timestamp when marking an already-read notification again.
- Do NOT rewrite base migration `1766479440000-AdminCommNotifs-CreateNotificationsTable.ts`.
- Do NOT add cross-DB physical FKs from `recipient_user_id` to `MASTER_DB.users`.
- Do NOT import sibling business modules, services, repositories, or DTOs; keep zero root bootstrap calls.
