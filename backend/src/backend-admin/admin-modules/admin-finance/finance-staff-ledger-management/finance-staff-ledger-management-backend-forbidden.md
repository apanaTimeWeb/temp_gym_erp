# Finance Staff Ledger Management — Backend Forbidden Patterns

1. **No `UPDATE` or `DELETE` on `ledger_entries`:** Always append compensating reversal journals (Rule 119).
2. **No Unbalanced Journals:** Every `(gym_id, journal_id, currency)` MUST balance `SUM(DEBIT) == SUM(CREDIT)`.
3. **No Floating-Point Money or Cross-Currency Summing.**
4. **No Duplicate `/admin/hr/staff` Route Registration:** Owned by `admin-hr/hr-staff-management` (Unit 4).
5. **No `forRoot()` / Barrels / Relative Imports / Sibling Business Imports / `any`.**
