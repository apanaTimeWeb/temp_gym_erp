# Forbidden Patterns & Architecture Boundaries: superadmin_analytics_reports_cancellations

1. **Cross-Submodule HTTP Coupling (Rule 11 P0):**
   - Never add `/api/v1/superadmin/reports/revenue`, `/api/v1/superadmin/reports/health`, `/api/v1/superadmin/export-data`, or generic `/superadmin/reports` `BASE` endpoints to `SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_API`.
2. **Hardcoded Cross-Module Paths or English UI Strings (Gates 1 & 8):**
   - Never hardcode `/frontend_superadmin/...` paths or English `title` tooltips inside components; use `SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_ROUTES` and `next-intl`.
3. **Production Mock Leakage (Gate 1):**
   - Never fall back to `MOCK_SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS` on query failures.
4. **Styling & Motion Violations (Gate 7):**
   - Zero hardcoded hex (`#...`), `bg-slate-*`, `dark:border-white/*`, `dark:border-rose-500/*`, `h-[2px]`, `text-[11px]`, or unprefixed transitions/animations (`motion-safe:` mandatory).
5. **Cross-Module & Relative Imports (Gate 2):**
   - Never use `../`, `./`, or `index.ts` barrel exports.
