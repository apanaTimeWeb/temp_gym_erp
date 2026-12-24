# Forbidden Patterns — `admin-gyms/gyms-comparison`

1. **No sibling coupling:** Zero imports from `gyms-branches-directory`, `gyms-health-alerts-monitoring`, or any other sibling submodule.
2. **No fake equipment counts (Rule 03):** Do not invent random or hardcoded equipment numbers while no equipment table exists in `TENANT_DB`.
3. **No rejected/draft expenses (Rule 118):** Only `expenses.status = 'APPROVED'` is permitted; never use `status <> 'REJECTED'`.
4. **No duplicate DDL/migrations:** Do not create entities or migrations for any read-only table.
5. **No raw HTTP status integers (Gate 7):** Always use `HttpStatus` enums.
6. **No `Idempotency-Key` on GET (Rule 103).**
7. **No float math on money (Rule 109):** Keep all SQL sums as `::bigint::text` and compute via `BigInt`.
8. **No relative imports, barrel files, `any`, `@ts-ignore`, or `console.log`.**
