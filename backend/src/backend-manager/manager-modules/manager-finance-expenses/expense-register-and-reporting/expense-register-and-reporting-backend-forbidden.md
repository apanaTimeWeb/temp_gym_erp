# Forbidden Rules — `manager-finance-expenses/expense-register-and-reporting`

1. **Duplicate DDL / Ownership Violation (Rule 39A):** Never create migrations or TypeORM entities for `TENANT_DB.expenses` inside `manager-finance-expenses`.
2. **Loose P&L Status Formula (Rule 118):** Never count `status <> 'REJECTED'` as paid expenses; `paidAmount` strictly sums `status = 'APPROVED'`.
3. **Monetary Floats (Rule 109):** Never accept, store, or emit floating-point currency amounts or divide by 100 in JSON payloads.
4. **Unsafe Receipt URLs / Injection (Rules 21, 46):** Never persist `javascript:`, `data:`, or non-`http(s)://` receipt URLs; never interpolate dynamic `orderBy` or unescaped `ILIKE` input.
5. **Unscoped Queries / Swallowed Errors (Rules 0G, 11, 20):** Always bind `gym_id`, `branch_id`, and `deleted_at IS NULL`; never convert DB failures into zero/empty results.
6. **Hard-Delete / Missing Idempotency (Rules 103, 111):** Never hard-delete `expenses`; always enforce UUIDv4 `Idempotency-Key` on `POST`/`PATCH`/`DELETE`.
7. **Sibling Imports / Barrels (Rules 0A.2, 84):** Zero imports from `backend-admin` or sibling submodules; zero `index.ts` barrel files.
