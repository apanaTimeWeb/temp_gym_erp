# Finance Staff Dues Management — Forbidden Patterns & Non-Negotiable Guards

- Do NOT write directly to sibling `ledger_entries` or `staff` tables; emit `FINANCE.STAFF_DUE.PAID` via `events_outbox` (Rule 0A.2 & Rule 50).
- Do NOT duplicate `/api/v1/admin/hr/staff` (Unit 4) or `/api/v1/admin/hr/summary` (Unit 11).
- Do NOT bypass `Idempotency-Key` UUIDv4 on `POST /api/v1/admin/hr/dues/pay` (Rule 103).
- Do NOT settle dues without deterministic FIFO `FOR UPDATE ORDER BY created_at ASC, id ASC` row locks or allow `settled_minor > due_minor` (Rule 109).
- Do NOT accept floating-point, zero, or negative payment amounts or mix currencies in one FIFO settlement.
- Do NOT rewrite base migration `1766479260000-AdminFinanceStaffDues-CreateStaffDuesTable.ts`.
- Do NOT add cross-DB physical FKs from `recorded_by_user_id` to `MASTER_DB.users`.
- Do NOT import sibling business modules, services, repositories, or DTOs; keep zero root bootstrap calls.
