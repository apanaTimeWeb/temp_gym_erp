# Forbidden Patterns — `payroll-and-ledger`

- NO mutating immutable `ledger_entries` rows (strictly append-only balanced journals).
- NO unbalanced journal postings (`SUM(DEBIT) != SUM(CREDIT)`).
- NO trusting client `status`/`pendingAmount` when inconsistent with `total_minor - paid_minor`.
- NO inventing fake TDS/PF/ESI deductions.
- NO duplicating `staff-directory` routes (`/manager/hr/staff*`).
- NO sibling `@Module`, entity, service, or repository imports.
- NO mutations without UUIDv4 `Idempotency-Key`.
- NO barrel `index.ts` files or `forRoot()` calls.
