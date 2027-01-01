# Finance Payroll Management — Forbidden Patterns & Non-Negotiable Guards

- Do NOT write directly to sibling `ledger_entries` or `staff` tables; always emit transactional `events_outbox` events (Rule 0A.2 & Rule 50).
- Do NOT duplicate `/api/v1/admin/hr/staff*` (Unit 4) or `/api/v1/admin/hr/summary` (Unit 11).
- Do NOT allow `paidMinor` to decrease on `PATCH /:id` (throws `409 PAYROLL.PAYMENT.REVERSAL_REQUIRED`, Rule 119).
- Do NOT bypass `Idempotency-Key` UUIDv4 on `POST` or `PATCH` (Rule 103).
- Do NOT invalidate Redis cache before `UnitOfWork` transaction commits (Rule 106).
- Do NOT rewrite base migration `1766479140000-AdminFinancePayroll-CreatePayrollsTable.ts`.
- Do NOT import sibling business modules, services, repositories, or DTOs; keep zero root bootstrap calls.
