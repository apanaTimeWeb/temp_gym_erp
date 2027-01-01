# Finance Salary Advance Management — Forbidden Patterns & Non-Negotiable Guards

- Do NOT write directly to sibling `ledger_entries` or `staff` tables; emit `FINANCE.ADVANCE.CREATED` via `events_outbox` (Rule 0A.2 & Rule 50).
- Do NOT duplicate `/api/v1/admin/hr/staff` (Unit 4) or `/api/v1/admin/hr/summary` (Unit 11).
- Do NOT bypass `Idempotency-Key` UUIDv4 on `POST /api/v1/admin/hr/advances` (Rule 103).
- Do NOT accept floating-point, zero, or negative advance amounts (Rule 109).
- Do NOT rewrite base migration `1766479200000-AdminFinanceAdvances-CreateSalaryAdvancesTable.ts`.
- Do NOT add cross-DB physical FKs from `recorded_by_user_id` to `MASTER_DB.users`.
- Do NOT import sibling business modules, services, repositories, or DTOs; keep zero root bootstrap calls.
