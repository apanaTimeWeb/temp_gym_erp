# Forbidden Patterns & Architecture Boundaries: superadmin_analytics_dashboard

1. **Cross-Submodule HTTP Coupling (Rule 11 P0):**
   - Never add sibling report endpoints (`/api/v1/superadmin/analytics/cancellations`, `/health`, `/reports`, `/retention-insights`) into `SUPERADMIN_ANALYTICS_DASHBOARD_API` or `SUPERADMIN_ANALYTICS_QUERY_KEYS`.
2. **Production Mock Leakage (Gate 1):**
   - Never fall back to fixture data or hardcoded currency (`'INR'`) when backend analytics fail or omit masked currency fields.
3. **Charts, Motion & Token Violations (Gates 3 & 7):**
   - Never import `recharts`, `chart.js`, or render `react-apexcharts` without `next/dynamic(..., { ssr: false })` and `CHART_COLORS`.
   - Zero hardcoded hex (`#...`), `rgb(...)`, inline `style={{}}`, duplicate `<h1>` headings in error states, currency-locked `IndianRupee` icons for multi-currency metrics, or animations without `motion-safe:`.
4. **Cross-Module & Relative Imports (Gate 2):**
   - Never use `../`, `./`, or `index.ts` barrel exports.
