# Finance Payouts Management — Forbidden Patterns & Non-Negotiable Guards

- Do NOT treat query `gymId` as a tenant override; it is strictly a branch UUID alias inside verified JWT `gymId`.
- Do NOT declare `@Get(':id')` before `@Get('pnl')` or `@Get('kpis')`.
- Do NOT invent COGS percentages, flat tax rates, or fake revenue/expense rows.
- Do NOT include `DRAFT`/`PENDING`/`REJECTED` expenses or unsettled payments in P&L rollups (Rule 118).
- Do NOT mix currencies in KPI totals (Rule 109).
- Do NOT rewrite base migration `1766479080000-AdminFinancePayouts-CreatePayoutsTable.ts`.
- Do NOT add cross-DB physical FKs from `approved_by_user_id` to `MASTER_DB.users`.
- Do NOT import sibling business modules, services, repositories, or DTOs; keep zero root bootstrap calls.
