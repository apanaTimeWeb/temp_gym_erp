# Forbidden Patterns — `admin-finance/finance-summary`

1. **No sibling coupling:** Zero imports from `finance-payments`, `finance-expenses`, `finance-revenue-report`, or any other sibling submodule.
2. **No silent method lumping (Rule 118):** Never merge `CHEQUE` or `ONLINE_GATEWAY` into `NetBanking` or `CASH`.
3. **No rejected/draft expenses (Rule 118):** Only `expenses.status = 'APPROVED'` is permitted; never use `status <> 'REJECTED'`.
4. **No duplicate DDL/migrations:** Do not create entities or migrations for `payments`, `payment_refunds`, `expenses`, `payrolls`, `branches`, or `tenant_settings`.
5. **No raw HTTP status integers (Gate 7):** Always use `HttpStatus` enums.
6. **No `Idempotency-Key` on GET (Rule 103).**
7. **No float math on money (Rule 109):** Keep all SQL sums as `::text` and compute via `BigInt`.
8. **No fake fallback business numbers** on DB errors — throw `FinanceSummaryQueryFailedException`.
9. **No relative imports, barrel files, `any`, `@ts-ignore`, or `console.log`.**
