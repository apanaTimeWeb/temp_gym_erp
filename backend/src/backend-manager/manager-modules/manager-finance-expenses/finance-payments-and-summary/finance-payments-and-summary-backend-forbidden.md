# Forbidden Rules — `manager-finance-expenses/finance-payments-and-summary`

1. **Unapproved Payment/Refund Mutations (`CONTRACT_CONFLICT`, Rule 1):** Never insert/update `payments`, `payment_refunds`, or `ledger_entries` here until product/domain owner resolves the conflict between FE `features.md` and `forbidden.md`.
2. **Loose Rule 118 Revenue/Expense Formula:** Never sum gross payments without deducting `PROCESSED`/`DISBURSED` refunds, and never include non-`APPROVED` expenses in `monthlyData`.
3. **Fake Export URLs / Unsanitized CSV (CWE-1236):** Never return fake S3/blank PDF URLs; always sanitize CSV formula cells (`=+\-@\t\r`) and use human `Amount (INR)` header.
4. **Raw PII in RAG Output (Rules 35, 117):** Always mask member email and phone in `?format=rag` Markdown projections.
5. **SQL String Interpolation (Rule 21):** Always parameterize date bounds, search terms, and arrays; never concatenate user input into SQL strings.
6. **Duplicate DDL / Sibling Imports (Rules 0A.2, 39A, 84):** Zero entities/migrations, zero sibling imports, zero `index.ts` barrel files.
