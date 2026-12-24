# `security-audit-logs-explorer` — Forbidden Rules

1. **NO mutations, updates, or deletes on `audit_logs`** — immutable append-only trail (Rule 30).
2. **NO cross-tenant or `gym_id IS NULL` platform log exposure** — always enforce `WHERE "gym_id" = $1::uuid`.
3. **NO unredacted `old_value`/`new_value` snapshots** — always scrub secrets/PII recursively (Rules 17, 35).
4. **NO binary CSV export route mount** — route via async `POST /api/v1/admin/data-export/requests` (`FCR-173`).
5. **NO `:id` registered before `/kpis` or `/actors`** (route shadowing bug).
6. **NO raw integer HTTP status codes** — always use `HttpStatus` enum (Gate 7).
7. **NO `Idempotency-Key` requirement on `GET` endpoints** (Rule 103).
8. **NO cross-module imports, relative imports, barrels, `any`, or `console.log`.**
9. **NO unauthorized frontend edits, Selenium, E2E, or external Python API tests.**
