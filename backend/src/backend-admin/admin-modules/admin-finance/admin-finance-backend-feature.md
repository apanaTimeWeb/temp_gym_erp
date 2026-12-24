# Domain: `admin-finance` — Master Feature Index

- **Aggregator Module:** `admin-finance.module.ts`
- **Active Submodules:**
  - `finance-staff-ledger-management/` (Unit 11 — Chart of Accounts, immutable double-entry `ledger_entries` with PG triggers, summary KPIs & per-staff running-balance ledger)
  - `finance-payments/` (Unit 12 — `payments` & `payment_refunds`, invoice/GST/tax-BPS metadata, PII-masked list & per-member payment history with `LATERAL` plan/refund traceability)
  - `finance-expenses/` (Unit 13 — `expenses`, metadata/CHECKs/receipt URL guard, paginated list & Rule 109/118 BIGINT per-currency `APPROVED`-only totals)
  - `finance-payouts-management/` (Unit 14 — `payouts`, BIGINT settlement snapshot columns, detail route, real tenant-TZ P&L statement & per-currency KPI rollups)
  - `finance-payroll-management/` (Unit 15 — `payrolls`, balance-math DB invariant, idempotent `POST`/`PATCH`, `FOR UPDATE` monotonic paid guard, transactional `events_outbox` + `audit_logs`)
  - `finance-salary-advance-management/` (Unit 16 — `salary_advances`, metadata/CHECKs, idempotent `POST /advances` returning `data: null`, transactional `FINANCE.ADVANCE.CREATED` outbox + `audit_logs`)
  - `finance-staff-dues-management/` (Unit 17 — `staff_dues`, balance-math & metadata CHECKs, FIFO `FOR UPDATE` idempotent `POST /dues/pay` returning `data: null`, transactional `FINANCE.STAFF_DUE.PAID` outbox + `audit_logs`)
  - `finance-branch-profit-and-loss/` (Unit 30 — read-only Rule 118 P&L parity per branch with real revenue/expense breakdowns & `?format=rag`)
  - `finance-payroll-report/` (Unit 31 — read-only branch-wise payroll summary report + local branch references & `?format=rag`)
  - `finance-plan-revenue-analytics/` (Unit 32 — read-only membership plan revenue attribution with `tier`, renewal rate, `meta` pagination & `?format=rag`)
  - `finance-profit-and-loss-report/` (Unit 33 — read-only Rule 118 P&L parity statement + KPI rollups + local branch refs & `?format=rag`)
  - `finance-revenue-report/` (Unit 34 — read-only Rule 118 revenue report with separate per-method breakdown, plans, monthly series, KPIs & `?format=rag`)
  - `finance-summary/` (Unit 35 — read-only Rule 118 finance summary KPIs, 6-enum per-method breakdown, tenant-TZ preset/custom time series & `?format=rag`)
- **Pending Submodules:** NONE (`13/13` complete).
