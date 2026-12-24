# Forbidden Patterns for `admin-hr/hr-staff-management`

1. **No Finance Mutations:** Never mutate `salary_advances`, `staff_dues`, `payrolls`, or `staff_ledger`; reject `advanceSalary`/`currentDue` in request DTOs.
2. **No Plaintext PII or Password Storage:** Never store raw Aadhaar, bank account, UPI, PAN, or `temporaryPassword` in `staff`, `audit_logs`, `events_outbox`, `idempotency_keys`, logs, or RAG.
3. **No PII Clobbering by Mask:** Never encrypt echoed `••••...` placeholders.
4. **No Cross-Tenant Branch Assignment:** Never bind a staff record to a `branch_id` belonging to another gym.
5. **No Sibling Module Imports or Writes to `branches`/Finance tables.**
6. **No Swallowed DB Errors or Fake Staff Rows.**
7. **No Unallowlisted Dynamic `ORDER BY` Columns.**
8. **No Pre-Commit Cache Invalidation.**
9. **No Relative Imports, Barrels, `any`, `console`, or `process.env`.**
10. **No Rewriting Applied Migration `1766478480000`.**
