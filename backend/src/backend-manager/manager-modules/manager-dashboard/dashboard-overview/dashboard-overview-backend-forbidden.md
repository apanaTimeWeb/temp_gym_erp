# Dashboard Overview — Forbidden Patterns

1. **NO mutations or DDL (Rule 39A):** Strictly read-only aggregate leaf.
2. **NO un-deducted refunds or non-settled revenue (Rule 118):** Always deduct `PROCESSED`/`DISBURSED` refunds from `PAID`/`COMPLETED`/`SETTLED` payments across KPIs and series.
3. **NO DB-error masking (Rule 03):** Never catch SQL errors and return `0` KPIs.
4. **NO PG server timezone math (Rule 71):** Anchor all month/day boundaries to `tenant_settings.business_timezone`.
5. **NO float/major-unit money conversion (Rule 109).**
6. **NO barrel `index.ts` or `.forRoot()` calls (Rules 0E, 84).**
