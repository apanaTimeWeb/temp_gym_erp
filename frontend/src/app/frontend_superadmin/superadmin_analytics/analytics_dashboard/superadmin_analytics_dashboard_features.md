# Feature Specification: superadmin_analytics_dashboard

## 1. Identity & Ownership
- **Role:** `frontend_superadmin`
- **Domain:** `superadmin_analytics`
- **Sub-Module:** `analytics_dashboard` (`superadmin_analytics_dashboard`)
- **Primary Route:** `/frontend_superadmin/superadmin_analytics/analytics_dashboard`
- **Primary Entry Component:** `SuperadminAnalyticsDashboardMain`
- **Status:** Enterprise Audit Repaired (Gates 1–8 Compliant)

## 2. Purpose & Business Scope
Provides Superadmins with SaaS platform financial & operational intelligence:
1. KPI cards for Monthly Income (MRR), ARR, Churn Rate (1-decimal percentage formatting), Active Gyms, and Average Revenue Per Gym (ARPU) with delta direction semantics.
2. Dynamic client-side `react-apexcharts` visualizations for Monthly Income Growth Trend (Area chart) and Gym Growth vs Members Lost (Bar chart), isolated in `SectionErrorBoundary`.
3. Secondary LTV and CAC ratio cards.
4. URL-synced date preset dropdown (`this_month`, `last_month`, `last_3_months`, `last_6_months`, `this_year`, `monthly`, `yearly`, `custom`) with responsive custom date bounds validation.

## 3. Navigation & Cross-Submodule Links
- Secondary domain navigation is provided cleanly by parent `superadmin_analytics/layout.tsx`; zero cross-submodule TypeScript imports exist.

## 4. Strict 1:1 API Ownership (`config/superadmin_analytics_dashboard.url_config.ts`)
Exports strictly `SUPERADMIN_ANALYTICS_DASHBOARD_ROUTES` and `SUPERADMIN_ANALYTICS_DASHBOARD_API` (`as const`):
- `GET /api/v1/superadmin/analytics` (`BASE`) — Fetches platform revenue metrics (`metrics`) and monthly series (`monthly`) validated at boundary by `AnalyticsApiDataSchema`.

## 5. Server State, Query Keys & Cache Reconciliation
- `SUPERADMIN_ANALYTICS_QUERY_KEYS` (`all`, `scoped(scope?)`, `byRange`, `scopedByRange(scope?, timeRange, customStart, customEnd)`).
- Wired via `usePermissions().user` `{ tenantId, userId }` to prevent cross-tenant/cross-user stale cache reads.
- Non-owning sibling keys (`retentionInsights`) removed.
- Disables API query execution when `timeRange === 'custom'` has missing/inverted dates.

## 6. Mutation Idempotency & Error Handling Lifecycle
- Read-only analytics dashboard.
- Layered error policy in `useSuperadminAnalyticsDashboardPage` via `sanitizeSuperadminAnalyticsMessage`: masks 5xx and SQL/stack patterns, surfaces safe 4xx domain `ApiFailure.message`, and shows localized `errors.network` / `errors.unexpected` for transport/runtime failures.

## 7. Forms, Validation & Guards
- `SuperadminAnalyticsDashboardDateFilterDropdown` validates custom start/end dates via `hasValidAnalyticsCustomRange`, marking invalid inputs with `aria-invalid` and announcing via `role="alert"`.

## 8. Security & Server-Side RBAC Enforcement
- Host Superadmin shell gates route access; backend `/api/v1/superadmin/analytics` enforces `SUPERADMIN` RBAC claims, HTTP-only cookies, and CORS origin controls server-side.

## 9. PII & Data Classification Table
| Field | Source | Classification | Storage / Masking Policy |
|---|---|---|---|
| `mrr`, `arr`, `arpu`, `ltv`, `cac`, `currency` | `/superadmin/analytics` | Aggregate Financial Metric | Formatted from minor units via `SuperadminAnalyticsFormatCurrency()` (en-dash `—` if currency absent); zero PII or `localStorage` persistence. |
| `cancellationRate`, `activeTenants`, `monthly[]` | `/superadmin/analytics` | Aggregate Operational Metric | Formatted with `formatPercent1dp()` and `Intl.NumberFormat`; zero PII fields exposed. |

## 10. File & Folder Structure
- `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`
- `config/`, `contracts/`, `api/`, `constants/`, `types/`, `schemas/`, `utils/`, `hooks/`, `components/`, `locales/`, `mocks/`, `tests/`

## 11. Next.js Route Boundaries
- Server `page.tsx` exports `Metadata` and wraps `SuperadminAnalyticsDashboardMain` in `Suspense`.
- `loading.tsx` / `SuperadminAnalyticsDashboardPageSuspenseSkeleton.tsx` provide deterministic skeleton dimensions.
- `error.tsx` logs non-PII `{ name, digest }` metadata; `not-found.tsx` links to `SUPERADMIN_ANALYTICS_DASHBOARD_ROUTES.MAIN`; `SuperadminAnalyticsDashboardSectionErrorBoundary.tsx` isolates KPI and chart crashes.

## 12. Visual Design System & Token Compliance
- Canonical semantic tokens only (`bg-card`, `bg-floating`, `bg-input`, `bg-primary-subtle`, `text-primary-text`, `text-text-primary`, `text-text-secondary`, `bg-success-bg text-success-text`, `bg-danger-bg text-danger-text`, `bg-warning-bg text-warning-text`, `border-border`, `border-border-input`, `focus:border-border-focus`, `ring-focus-ring`, `text-page-title`, `text-section-title`, `text-kpi`, `CHART_COLORS`).

## 13. Motion & Reduced-Motion Compliance
- All animations and transitions use `motion-safe:` (`motion-safe:duration-base`, `motion-safe:animate-pulse`, `motion-safe:active:scale-95`).

## 14. Responsive Layout & Breakpoints
- Date filter controls and custom start/end date inputs stack cleanly (`flex-col sm:flex-row`, `w-full sm:w-48`, `w-full sm:w-auto`) to prevent overflow down to `320px`.
- KPI cards scale across `1 -> 2 -> 3 -> 5` columns (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5`).

## 15. Accessibility (WCAG 2.2 AA)
- Single `<h1>` page heading (`PageHeader`), `<h2>` in error banners and chart cards, `role="alert"` on errors, `role="status"` on loading/empty states, `44px` minimum touch targets on date inputs and action buttons.

## 16. Localization (i18n)
- Co-located `superadmin_analytics_dashboard_en.json` and `superadmin_analytics_dashboard_hi.json` under namespace `superadmin_analytics` with `100%` key parity and `0` merge collisions.

## 17. Logging & Telemetry Privacy
- `error.tsx` emits non-PII `{ name, digest }` only to `@/lib/logger`; zero `console.*` in source.

## 18. Data Tables, Empty States & 5-Gate Split Assessment
- Dedicated `SuperadminAnalyticsDashboardChartEmptyState.tsx` renders accessible fallback when `monthly[]` is empty.
- **5-Gate Qualification (2026-12-19):** Total files = `77`, counted executable business files = `38` (`>25` heuristic — reviewed below).
  - (a) Independent navigation URL: Yes (`/frontend_superadmin/superadmin_analytics/analytics_dashboard`).
  - (b) Independent state & lifecycle: Yes (single read-only `/superadmin/analytics` query).
  - (c) Counted business files: `38`.
  - (d) Independently testable: Yes (20 Vitest test files + isolated MSW harness).
  - (e) Backend entity lifecycle & 1:1 API: Yes (`GET /superadmin/analytics` only; reports already live in sibling submodules).
- **Split Decision:** **NO SPLIT** — all KPI cards, 2 charts, LTV/CAC cards, and date filter consume one cohesive API call and single read-only view.

## 19. Dependencies & Host Compatibility
- Dynamic `react-apexcharts` (`ssr: false`), `lucide-react` (`size={18} strokeWidth={2}`), `date-fns`, TanStack Query v5, Zod, `next-intl`.

## 20. Verification, Run & Test Harness
- Vitest + RTL: `npx vitest run src/app/frontend_superadmin/superadmin_analytics/analytics_dashboard`
- Development harness: `tests/harness/SuperadminAnalyticsDashboardDevelopmentHarness.tsx`
- Playwright E2E: `playwright_E2E/frontend_superadmin_e2e/superadmin_analytics/superadmin_analytics_e2e.spec.ts`

## 21. Portability & Host Decoupling
- Strict `@/` imports, zero barrels (`index.ts`), zero relative paths, host contracts typed in `contracts/host-stubs.d.ts`.

## 22. Known Constraints & Audit Sign-Off
- **Backend Parity Note (2026-12-23):** Live endpoint `GET /api/v1/superadmin/analytics` aggregates `MASTER_DB.platform_saas_subscriptions` & `platform_saas_plans` (dominant active currency, `ANNUAL/12` MRR normalization, `LATERAL` fan-out-free series capped at `60` months). `cac` returns `0` honestly (no marketing-spend table yet). `arrDeltaPercent` currently equals equal-period delta (UI label `from_last_year` logged for future alignment).
- Requires live backend `GET /api/v1/superadmin/analytics` returning `ApiResponse<AnalyticsApiData>`. Zero production mock fallbacks.
