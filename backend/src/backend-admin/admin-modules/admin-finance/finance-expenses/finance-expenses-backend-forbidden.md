# Finance Expenses — Forbidden Patterns & Non-Negotiable Guards

- Do NOT mount `/admin/finance/payments/fetchExpenses` or `/admin/finance/summary` inside `finance-expenses`.
- Do NOT mix different currencies in `totalAmountMinor` or `approvedTotalAmountMinor` (Rule 109).
- Do NOT treat `DRAFT`, `PENDING`, or `REJECTED` rows as P&L-approved expenses in `approvedTotalAmountMinor` (Rule 118).
- Do NOT pass unvalidated `javascript:` or `data:` `receiptUrl` strings through API responses or DB constraints.
- Do NOT rewrite base migration `1766479020000-AdminFinanceExpenses-CreateExpensesTable.ts`.
- Do NOT add cross-DB physical FKs from `recorded_by_user_id` or `approved_by_user_id` to `MASTER_DB.users`.
- Do NOT import sibling business modules, services, repositories, or DTOs; keep zero root bootstrap calls.
