# Trainer Earnings — Dependencies Map (`Rule 49`)

- `earnings-overview-and-ledger` owns `NONE` (reads `payrolls`, `staff`, `coaching_sessions`; inserts `PENDING` rows into `admin-finance`-owned `salary_advances`). Emits `TRAINER_EARNINGS.ADVANCE.REQUESTED`.
- Sibling module imports: `NONE`.
