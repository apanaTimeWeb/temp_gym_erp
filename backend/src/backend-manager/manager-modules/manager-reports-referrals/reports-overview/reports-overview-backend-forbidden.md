# Forbidden Rules — `manager-reports-referrals/reports-overview`

1. **Unapproved Export Jobs (`CONTRACT_CONFLICT`, Rule 20):** Never enqueue or return fake report export jobs for `MANAGER` until export policy conflict is resolved.
2. **Loose Rule 118 P&L Formula:** Always deduct `PROCESSED`/`DISBURSED` refunds from settled payments and include `expenses.status = 'APPROVED'` strictly.
3. **Cross-Branch Revenue Leak (Rules 0G, 16):** Never expose sibling branches' revenue or member counts inside `branchComparisons`.
4. **Fake Benchmarks / Swallowed Errors:** Never invent target benchmark values or convert DB failures into zero KPIs.
5. **Duplicate DDL / Sibling Imports (Rules 0A.2, 39A, 84):** Zero entities/migrations, zero sibling imports, zero `index.ts` barrel files.
