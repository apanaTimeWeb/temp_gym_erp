# Earnings Overview And Ledger — Forbidden Directives

1. **Never multiply incoming `amount` by 100 again or use floating-point math for money.** FE sends integer minor units (paise). *(Rule 109)*
2. **Never invent fake TDS, commission rates, commission tiers, or bonus/session ledger rows.** Return honest `0` / `[]` when DB columns/rows are absent. *(Gate 1 #03)*
3. **Never write `ledger_entries` on a `PENDING` advance request.** Double-entry journals post only upon admin/manager approval & disbursement. *(Rule 119)*
4. **Never decrypt or expose `bank_account_encrypted` or log raw advance `reason` in outbox/audit/RAG.** *(Rule 30, 35, 53, 117)*
5. **Never duplicate `payrolls`, `salary_advances`, or `ledger_entries` DDL.** Single owner is `admin-finance`. *(Rule 39A)*
6. **Never bypass `Idempotency-Key` or `UnitOfWork` on `POST /advance-request`.** *(Rule 8A, 22, 103)*
7. **Never import sibling trainer sub-modules or place business files in `trainer-earnings/` root.** *(Rule 0A.2)*
