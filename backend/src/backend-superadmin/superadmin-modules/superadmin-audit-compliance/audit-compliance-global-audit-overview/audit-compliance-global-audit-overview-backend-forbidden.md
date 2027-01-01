# audit-compliance-global-audit-overview — Forbidden Patterns

1. **No `deleted_at` filter on `audit_logs`** — `audit_logs` extends `BaseImmutableEntity` and has no `deleted_at` column.
2. **No `a.actor_id::uuid` cast** — `actor_id` is `varchar(128)` and holds non-UUID system IDs (`'system-cron'`); always join `u."id"::text = a."actor_id"`.
3. **No raw `old_value` / `new_value` JSON dumps or `users.email` in responses.**
4. **No `totalPages: 0`** — FE strict Zod schema requires `totalPages >= 1` and `page <= totalPages`.
5. **No duplicate `POST /export-data` controller** — Owner is `account-profile-overview` (`Unit 01`).
6. **No sibling TypeScript imports, `exports:`, barrels, relative imports, `any`, `process.env`, or `console.log`.**
7. **No `@Idempotent()` on `GET` endpoints** (Rule 103).
8. **No `.gitkeep` left inside populated directories.**
