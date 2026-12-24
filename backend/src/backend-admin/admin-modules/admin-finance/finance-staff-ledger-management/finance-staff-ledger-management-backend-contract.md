# Finance Staff Ledger Management — Backend Contract

## Owned Endpoints (Zero Collision with Unit 4 `/admin/hr/staff`)
1. `GET /api/v1/admin/hr/summary?branchId=&format={json|rag}` -> `ApiResponse<FinanceStaffLedgerSummaryWire>`
2. `GET /api/v1/admin/hr/staff/:id/ledger?sortKey={date|type|credit|debit|balance}&sortDir={asc|desc}&format={json|rag}` -> `ApiResponse<LedgerEntryWire[]>`

## Invariants (Rules 109 & 119)
- `ledger_entries` is strictly append-only (`TRG_ledger_entries_no_mut` raises `55000`).
- Every `(gym_id, journal_id, currency)` balances `SUM(DEBIT) == SUM(CREDIT)` (`TRG_ledger_journal_bal` raises `23514`).
- Exact `BigInt` running balances computed per currency before post-balance sorting.
