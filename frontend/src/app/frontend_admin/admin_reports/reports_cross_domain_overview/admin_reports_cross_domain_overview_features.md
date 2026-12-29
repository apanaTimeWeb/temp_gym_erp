---
module: admin_reports/reports_cross_domain_overview
platform: web
status: active
---
# Admin Reports Cross-Domain Overview — Feature Specification

## 1. Purpose
Provide executive cross-domain analytics (collections KPIs, multi-month financial/attendance/growth ApexCharts, and branch benchmarks) alongside an index of report destinations owned by Attendance, Sales, and Finance.

## 2. User Stories
Administrators inspect network-wide monthly trends and branch performance benchmarks from a single live API overview, and navigate directly to detailed domain report workflows.

## 3. Scope
Read-only cross-domain executive summary backed by `GET /admin/reports/cross-domain/overview` (`apiFetch<T>`) plus canonical navigation catalog links.

## 4. Non-Scope
Attendance exports, Sales membership analytics, Finance ledger/payroll reports, and CRUD mutations remain strictly inside their owning autonomous leaves.

## 5. Screen Inventory
Header actions (`Gym Comparison Benchmarks`, `Export Raw Data`), Executive Performance Analytics section (3 chart view tabs, Refresh action, KPI strip, dynamic ApexCharts visualization, Branch Performance Contribution grid), and Domain-Specific Detailed Reports catalog grid.

## 6. Route Contract
Canonical route: `/frontend_admin/admin_reports/reports_cross_domain_overview`. External links resolve via `ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_ROUTES`.

## 7. Navigation Contract
The Reports domain root redirects to `ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_ROUTES.root`; branch benchmark cards link to `ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_ROUTES.branchDirectorySearch(name)` and catalog cards route directly to owning domain report leaves.

## 8. Data Requirements
Live executive summary (`summary`, `monthlyTrends`, `branchBenchmarks`) loaded via TanStack Query v5 scoped by `QueryTenantScope` (`tenantId`, `branchId`, `role`). Zero hardcoded mock data arrays exist in production components or hooks.

## 9. API Contract
- Owned 1:1 Endpoint: `GET /admin/reports/cross-domain/overview` (`ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_API.overview`).
- Enforced through `apiFetch<T>` envelope checks (`ApiSuccess<T> | ApiFailure`) and Zod runtime schema `adminReportsCrossDomainOverviewSchema`.

## 10. Types and Schemas
Typed interfaces in `types/AdminReportsCrossDomainOverviewTypes.ts`; runtime Zod schemas in `schemas/AdminReportsCrossDomainOverviewSchemas.ts`.

## 11. State Ownership
Server data owned by TanStack Query (`ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_QUERY_KEYS.overview(scope)`); chart tab selection is local transient component hook state. Zero business entities persisted in browser storage.

## 12. Forms and Validation
Read-only analytics view; no form submissions or mutations.

## 13. Permissions & Server Enforcement
Host and backend RBAC enforce tenant/admin authorization on `GET /admin/reports/cross-domain/overview`; `usePermissions().user` scopes cache keys cleanly per tenant and role (`QueryTenantScope`). Destination leaves remain guarded independently.

## 14. Loading, Empty, and Error States
Skeleton loading placeholder (`loading.tsx` + inline `isPending` skeleton), explicit `role="alert"` error banner with working Retry button (`refetch()`), and `role="status"` empty state for zero analytics periods.

## 15. Accessibility
WCAG 2.2 AA compliance: `min-h-11 min-w-11` targets, `aria-pressed` chart view buttons, native semantic `<progress>` bars with `aria-label`, `focus-visible:ring-focus-ring`, `aria-hidden="true"` on decorative icons.

## 16. Responsive Contract
Mobile-first stacked header actions and responsive grids (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`, `md:grid-cols-2 lg:grid-cols-3`) validated across `320px..1920px`.

## 17. Localization
All user-facing copy externalized in `locales/admin_reports_cross_domain_overview_{en,hi}.json` under `reports_cross_domain_overview` and domain navigation keys; numeric/currency formatting uses locale-aware `Intl.NumberFormat`.

## 18. Security and Privacy
Zero PII fields, zero secrets, zero `localStorage`/`sessionStorage`, zero `dangerouslySetInnerHTML`, zero inline `style={{}}`.

## 19. Tests
- `tests/AdminReportsCrossDomainOverviewRoutes.test.ts` (Rule 11 route/API contract)
- `tests/AdminReportsCrossDomainOverviewApi.test.ts` (live API + Zod rejection tests)
- `tests/hooks/useAdminReportsCrossDomainOverview.test.ts` (tenant-scoped Query key & tab hook)
- `tests/components/AdminReportsCrossDomainOverview.test.tsx` (loading, error/retry, empty, and live rendered KPIs/branches/links)

## 20. Standalone Run / Mock Harness
MSW handlers (`AdminReportsCrossDomainOverviewMockHandlers.ts`) serve `ADMIN_REPORTS_OVERVIEW_ACTIVE_DATA_FIXTURE` on `*${ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_API.overview}` exclusively inside tests/harnesses (`bootstrap.ts`).

## 21. Portability Guide
Copy the `reports_cross_domain_overview` folder cleanly; requires host `@/lib/api`, `@/lib/usePermissions`, `@/lib/display_value`, Next.js, TanStack Query v5, next-intl, react-apexcharts, lucide-react, and Zod.

## 22. Version History
Audited & upgraded to live-backend enterprise contract with 1:1 owned overview endpoint, dynamic ApexCharts, semantic design tokens, and behavioral RTL coverage.

## Sequential Audit Repair v2 (Unit 37)
- **Dotted i18n, Query Scope & Fail-Closed Currency:** Replaced 4 dotted `useTranslations` calls (`BranchBenchmarks`, `Chart`, `KpiStrip`, `error.tsx`) with single-segment `useTranslations('reports_cross_domain_overview')`. Added typed `AdminReportsOverviewTenantScope` (`userId?: string`) in `query_keys.ts` and passed `userId: user?.id` in `useAdminReportsCrossDomainOverview.ts` (test updated). Removed invented `'INR'` fallbacks from `Schemas.ts` and `Formatters.ts` (fails closed to `displayValue(null)` when currency code is missing/invalid).
- **Error Isolation, A11y, Contrast & Contracts:** Added `AdminReportsCrossDomainOverviewSectionErrorBoundary.tsx` + test wrapping `KpiStrip`, `Chart`, `BranchBenchmarks`, and `CatalogGrid` inside semantic `<main>`. Converted `loading.tsx` to async SC with `role="status"`, `aria-busy`, `aria-live`, `sr-only`, and stable keys; added `role="status"`/`aria-live`/`sr-only` to `Overview` pending skeleton; added `logger.error` to `error.tsx`. Switched `hover:text-primary`/`group-hover:text-primary` text to `primary-text`, added `tabular-nums`, switched `Api.test.ts` to `StatusCodes.SERVICE_UNAVAILABLE`, aligned `host-stubs.d.ts` with `src/lib/api.ts`, and added 2 EN/HI keys (`55/55` parity). Backend/Playwright/browser runtime remain pending.

## Unit 36 Combined FE↔BE Verification (2026-12-29)
- Aligned EN/HI `chart.attendanceTitle`/`attendanceSubtitle` strictly with live BE SQL (`subject_type = 'MEMBER'`, member check-ins only).
- Aligned `ADMIN_REPORTS_OVERVIEW_EMPTY_DATA_FIXTURE.summary.peakWindowLabel` to `'N/A'` matching BE `CROSS_DOMAIN_DEFAULTS.NO_PEAK_WINDOW`.
- Added `tests/AdminReportsCrossDomainOverviewParity.test.ts` covering Zod schema bounds, negative profit/growth/margin, `peakWindowLabel: 'N/A'`, and member-only label parity.
