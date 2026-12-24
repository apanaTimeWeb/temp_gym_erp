# Forbidden Patterns — `admin-hr/hr-performance-analytics`

1. **No sibling coupling:** Zero imports from `hr-staff-management` or any other sibling submodule.
2. **No fabricated ratings or member attributions (Rule 03):** Return honest `0` with `*Available: false` until authoritative DB tables/columns exist.
3. **No raw `ORDER BY` interpolation:** Map `sortKey` strictly via `SORT_SQL` allowlist.
4. **No PII exposure:** Never select/return staff `email`, `phone`, `pan_encrypted`, `bank_name`, or `ifsc_code`.
5. **No duplicate DDL/migrations.**
6. **No raw HTTP status integers (Gate 7) or `Idempotency-Key` on GET (Rule 103).**
7. **No relative imports, barrel files, `any`, `@ts-ignore`, or `console.log`.**
