# analytics-reports-center — Forbidden Patterns

1. **No duplicate sibling controllers** — Do NOT implement `/superadmin/reports/cancellations` (owned by Unit 06), `/superadmin/reports/health` (owned by Unit 08), or `/superadmin/export-data` (owned by Unit 01) inside this submodule.
2. **No DDL ownership or writes** — Read-only `MASTER_DB` queries only; zero entities, migrations, or `INSERT`/`UPDATE`/`DELETE` statements.
3. **No multi-currency mixing** — Never sum `amount_minor` across currencies without an approved FX table.
4. **No Cartesian fan-out joins** — Keep `act`, `nw`, and `can` in separate `LATERAL` subqueries.
5. **No clamping `netRevenue` to zero** — Negative net revenue (`newRevenue < cancelledRevenue`) is real accounting data.
6. **No unbounded `generate_series`** — Enforce `REPORTS_MAX_SERIES_MONTHS = 60`.
7. **No sibling TypeScript imports, `exports:`, barrels, relative imports, `any`, `process.env`, or `console.log`.**
8. **No `@Idempotent()` on `GET` endpoints** (Rule 103).
9. **No mock/fake fallback data in production services or hiding DB failures as `[]` or `0`.**
10. **No `.gitkeep` left inside populated directories** (keep `.gitkeep` inside empty `reports-center-adapters/` and `reports-center-jobs/`).
