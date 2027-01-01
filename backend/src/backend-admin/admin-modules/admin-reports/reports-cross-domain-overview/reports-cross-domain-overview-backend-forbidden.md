# Forbidden Patterns — `admin-reports/reports-cross-domain-overview`

1. **No sibling coupling:** Zero imports from `admin-finance`, `admin-attendance`, `admin-sales`, or `admin-gyms`.
2. **No rejected/draft expenses (Rule 118):** Only `expenses.status = 'APPROVED'` is permitted.
3. **No fake peak window labels or mock trends (Rule 03):** Return `'N/A'` when zero check-ins exist.
4. **No duplicate DDL/migrations or raw HTTP status integers (Gate 7).**
5. **No relative imports, barrel files, `any`, `@ts-ignore`, or `console.log`.**
