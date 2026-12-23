# Feature Specification: superadmin_analytics_reports_cancellations

## 1. Identity & Ownership
- **Role:** `frontend_superadmin`
- **Domain:** `superadmin_analytics`
- **Sub-Module:** `analytics_reports_cancellations` (`superadmin_analytics_reports_cancellations`)
- **Primary Route:** `/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations`
- **Primary Entry Component:** `SuperadminAnalyticsReportsCancellationsMain`
- **Status:** Enterprise Audit Repaired (Gates 1–8 Compliant)

## 2. Purpose & Business Scope
Analyzes platform tenant cancellations and churn drivers:
1. Interactive search (`300ms` debounced by gym/owner/reason), plan tier filter (`ALL`, `ENTERPRISE`, `PRO`, `STARTER`, `BASIC`), and URL date filters (`preset`, `startDate`, `endDate`).
2. Dynamic ApexCharts Donut chart showing cancellation reason distribution alongside summary KPI totals.
3. Responsive table/card ledger linking to owning gyms directory and billing plans routes.

## 3. Navigation & Cross-Submodule Links
- Navigates strictly via `SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_ROUTES` (`REPORTS_CENTER`, `GYMS_DIRECTORY?search=`, `BILLING_PLANS?search=`). Zero cross-submodule code imports.

## 4. Strict 1:1 API Ownership (`config/superadmin_analytics_reports_cancellations.url_config.ts`)
Exports strictly `SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_ROUTES` and `SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_API` (`as const`):
- `GET /superadmin/reports/cancellations` (`CANCELLATIONS`) — Fetches cancellation rows validated by `SuperadminAnalyticsReportsCancellationsListDataSchema`.
- Non-owning endpoints (`/revenue`, `/health`, `/export-data`) removed per Rule 11.

## 5. Server State, Query Keys & Cache Reconciliation
- `SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_QUERY_KEYS` (`all`, `scoped`, `lists`, `list`, `scopedList(scope, queryParams)`).
- Actor/tenant scope built from `usePermissions().user` (`tenantId`, `userId`, `role`) via `buildSuperadminAnalyticsReportsCancellationsScopeKey`.
- TanStack Query v5 `placeholderData` retains previous rows only when `previousQuery?.queryKey[2] === scopeKey` (zero cross-scope data leakage).

## 6. Mutation Idempotency & Error Handling Lifecycle
- Read-only reporting sub-module.
- Layered error reporting via `sanitizeSuperadminAnalyticsReportsCancellationsMessage` (`utils/SuperadminAnalyticsReportsCancellationsFeedback.ts`): masks `5xx` (`StatusCodes.INTERNAL_SERVER_ERROR`), empty, and SQL/ORM/stack-trace strings with localized `ui.reports_could_not_be_loaded_56a2a15d`; preserves safe `4xx` domain messages; uses localized `errors.network` / `errors.unexpected` for transport failures.

## 7. Forms, Validation & Guards
- Filter inputs sanitize calendar bounds (`/^\d{4}-\d{2}-\d{2}$/`) and search strings (`trim().slice(0, 200)`) before querying API.

## 8. Security & Server-Side RBAC Enforcement
- Host Superadmin shell gates route access; backend `/superadmin/reports/cancellations` validates `SUPER_ADMIN` RBAC claims and HTTP-only session cookies server-side.

## 9. PII & Data Classification Table
| Field | Source | Classification | Storage / Masking Policy |
|---|---|---|---|
| `id`, `gymName`, `plan`, `reason` | `/superadmin/reports/cancellations` | Tenant / Operations | Rendered safely via `displayValue()`; zero `localStorage` persistence. |
| `ownerName` | `/superadmin/reports/cancellations` | Owner Identity | Rendered in table detail with `displayValue()`; never emitted to telemetry logs. |
| `mrr`, `cancelledAt`, `daysActive` | `/superadmin/reports/cancellations` | Financial / Lifecycle | Formatted via currency formatter, locale `date-fns`, and `Intl.NumberFormat`. |

## 10. File & Folder Structure
- `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`
- `config/`, `contracts/`, `api/`, `constants/`, `types/`, `schemas/`, `utils/`, `hooks/`, `components/`, `locales/`, `mocks/`, `tests/`

## 11. Next.js Route Boundaries
- Server `page.tsx` exports `Metadata` and wraps `SuperadminAnalyticsReportsCancellationsMain` in `Suspense`.
- `loading.tsx` delegates to `SuperadminAnalyticsReportsCancellationsPageSuspenseSkeleton`.
- `error.tsx` logs `{ name, digest }` via `@/lib/logger`; `not-found.tsx` links to `MAIN`; `SectionErrorBoundary` isolates Panel crashes.

## 12. Visual Design System & Token Compliance
- 100% canonical tokens (`bg-card`, `bg-floating`, `bg-input`, `border-border`, `border-border-input`, `focus:border-border-focus`, `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-danger-text`, `bg-danger-bg`, `ring-focus-ring`, `CHART_COLORS`). Zero hex gradients, zero opacity modifiers, zero arbitrary brackets.

## 13. Motion & Reduced-Motion Compliance
- Transitions and animations guarded by `motion-safe:` (`motion-safe:duration-base`, `motion-safe:animate-pulse`, `motion-safe:active:scale-95`).

## 14. Responsive Layout & Breakpoints
- Filter bar wraps cleanly (`flex-col sm:flex-row flex-wrap`, `min-w-48`); `<768px` table switches to stacked vertical cards via `MOBILE_CARD_TABLE_CLASSES`.

## 15. Accessibility (WCAG 2.2 AA)
- Single `<h1>`, `scope="col"` on all 6 headers, `44px` minimum touch targets (`min-h-11`, `min-w-11`), localized `title` and `aria-label` descriptions.

## 16. Localization (i18n)
- Co-located `analytics_reports_cancellations_en.json` and `analytics_reports_cancellations_hi.json` (`109/109` keys, `0` collisions in `npm run i18n:merge`).
- HI `exporting_6cf5a1d2` uses typographic ellipsis (`निर्यात हो रहा है…`) matching sibling `analytics_reports_center`.
- Shared namespace note: `superadmin_analytics_reports` is shared with siblings `analytics_reports_center` (B17) and `analytics_reports_health` (B19); `module.name` stays aligned until a coordinated sibling rename.

## 17. Logging & Telemetry Privacy
- Non-PII `{ name, digest }` logged only in `error.tsx`.

## 18. Data Tables & Empty States
- Dedicated `SuperadminAnalyticsReportsCancellationsEmptyState.tsx` with Clear Filters CTA when filters active.

## 19. Dependencies & Host Compatibility
- Dynamic `react-apexcharts` (`ssr: false`), `lucide-react` (`size={18} strokeWidth={2}`), TanStack Query v5, Zod, `date-fns`, `next-intl`.

## 20. Verification, Run & Test Harness
- Inventory: `39` total files, `18` business source files (`components/hooks/api/constants/types/schemas/utils`; `5–20` Goldilocks target — **NO SPLIT**), `5` Vitest test files (`14/14` tests).
- Vitest + RTL: `npx vitest run src/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/tests`
- Harness: `tests/harness/SuperadminAnalyticsReportsCancellationsDevelopmentHarness.tsx` (supports `locale?: 'en' | 'hi'`)
- E2E: `playwright_E2E/frontend_superadmin_e2e/superadmin_analytics/superadmin_analytics_reports_cancellations_e2e.spec.ts` (browser verification waived by user)

## 21. Portability & Host Decoupling
- Strict `@/` paths, zero barrels, zero relative imports.

## 22. Known Constraints & Audit Sign-Off
- Requires live `GET /superadmin/reports/cancellations` returning `ApiResponse<CancellationsRecord[]>`. Zero mock fallback in production.
- Backend repo / OpenAPI specs are absent from this workspace; live API ownership and runtime browser verification remain open (`X = 0/35`).
- **Backend Parity Note (2026-12-23):** Live endpoint `GET /api/v1/superadmin/reports/cancellations` joins `MASTER_DB.platform_saas_subscriptions` (`CANCELLED`), `platform_gyms` (including soft-deleted), `platform_saas_plans` (`ANNUAL/12` MRR), and `LATERAL` latest `platform_gym_lifecycle_events.reason` (`'Not specified'` fallback), capped at `500` rows. `useSuperadminAnalyticsReportsCancellationsPage` now sanitizes unknown URL `preset` values back to `'THIS_MONTH'`.
- Shared `superadmin_analytics_reports` locale namespace with B17 (`analytics_reports_center`) and B19 (`analytics_reports_health`).
