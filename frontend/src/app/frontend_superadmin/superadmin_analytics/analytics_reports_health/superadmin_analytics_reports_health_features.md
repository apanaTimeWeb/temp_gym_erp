---
role: superadmin
domain: superadmin_analytics
submodule: analytics_reports_health
version: 19
source_contract: live-backend-connected-enterprise-audit
status: AUDITED_AND_REPAIRED
---
# analytics_reports_health — Enterprise Sub-Module Contract

## 1. Scope and Non-Scope (Module Purpose, System Context & Dependencies)

Independently routable Superadmin Tenant Health analytics view displaying per-gym health scores (`0–100`), grade badges (`A–F`), member counts, last-login dates, payment standing, feature usage percentages, and open support ticket counts. Filterable by URL-synchronized date presets, custom start/end bounds, 300ms-debounced gym name search, and subscription plan. Revenue and cancellation workflows live in sibling submodules (`analytics_reports_center`, `analytics_reports_cancellations`).

## 2. Screen Inventory & Component Responsibility Map

Route: `/frontend_superadmin/superadmin_analytics/analytics_reports_health` (`page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`).

| File | Responsibility |
|---|---|
| `components/SuperadminAnalyticsReportsHealthMain.tsx` | Orchestrates header, link to Reports Center, URL-synced filters (`preset`, `startDate`, `endDate`, `search`, `planFilter`), and error boundary |
| `components/SuperadminAnalyticsReportsHealthPageSuspenseSkeleton.tsx` | Route-level `Suspense` fallback skeleton with `role="status"` and `aria-busy="true"` |
| `components/SuperadminAnalyticsReportsHealthSectionError.tsx` | Accessible section-level error banner with layered 4xx/5xx feedback and Retry trigger |
| `components/SuperadminAnalyticsReportsHealthSectionErrorBoundary.tsx` | React ErrorBoundary isolating panel render faults with non-PII `@/lib/logger` telemetry |
| `components/reports_center_tabs/SuperadminAnalyticsReportsHealthPanel.tsx` | Renders `<768px` mobile card stack and `>=768px` semantic desktop table |
| `components/reports_center_tabs/SuperadminAnalyticsReportsHealthMobileCard.tsx` | Mobile `<article>` + `<dl>` card preserving zero-overflow `320px` readability |
| `components/reports_center_tabs/SuperadminAnalyticsReportsHealthRow.tsx` | Desktop `<tr>` row with `scope="row"`, `ProgressBar`, grade badge, payment icons, and ticket threshold tone |
| `components/reports_center_tabs/SuperadminAnalyticsReportsHealthEmptyState.tsx` | Accessible empty state when no records match filters |
| `components/reports_center_states_and_feedback/SuperadminAnalyticsReportsHealthProgressBar.tsx` | SVG progress geometry primitive (`0–100`) |

## 3. Navigation Contract & User Flows

- Canonical route: `/frontend_superadmin/superadmin_analytics/analytics_reports_health` (`SUPERADMIN_ANALYTICS_REPORTS_HEALTH_ROUTES.MAIN`)
- Cross-navigation: Back link targets `/frontend_superadmin/superadmin_analytics/analytics_reports_center` (`SUPERADMIN_ANALYTICS_REPORTS_HEALTH_ROUTES.REPORTS_CENTER`).
- Filters commit to URL search params (`preset`, `startDate`, `endDate`, `search`, `planFilter`) so filtered views are bookmarkable and shareable.

## 4. API Contract & UI Data Requirements

Strict Rule 11 1:1 backend ownership (`config/superadmin_analytics_reports_health.url_config.ts`):

| Operation | HTTP Method | Endpoint Constant | Request Params | Response Schema |
|---|---|---|---|---|
| `superadminReportsHealthApi.fetchHealthReports` | `GET` | `SUPERADMIN_ANALYTICS_REPORTS_HEALTH_API.REPORT` (`/superadmin/reports/health`) | `preset`, `startDate`, `endDate`, `search`, `plan` | `SuperadminAnalyticsReportsHealthApiResponseSchema(z.array(TenantHealthScoreSchema))` |

Transport uses `superadminReportsCenterApiFetch` delegating to `@/lib/api` (`apiFetch`) with `Accept-Language`, `credentials: 'include'`, `dataSchema`, and `responseSchema`. Zero sibling endpoints (`/revenue`, `/cancellations`, `/export-data`) exist in this module.

## 5. Query Key Registry & Server State

- Registry: `api/superadmin_analytics_reports_health.query_keys.ts` (`SUPERADMIN_ANALYTICS_REPORTS_HEALTH_QUERY_KEYS`, `SuperadminAnalyticsReportsHealthScope`, `buildSuperadminAnalyticsReportsHealthScopeKey`).
- Cache identity: `scopedList(scope, params)` → `['superadmin_analytics', 'analytics_reports_health', '<tenantId>:<userId>:<role>', 'list', params]`, wired from `usePermissions().user`.
- `useQuery` `placeholderData` retains previous rows only when `previousQuery?.queryKey[2] === scopeKey` (zero cross-scope data leakage).

## 6. Mutation Inventory & Lifecycle Operations

Read-only analytics view; zero client mutations or optimistic writes exist in this module.

## 7. Permissions and Role Rules

- Surface scoped to Superadmin role shell (`frontend_superadmin`).
- **Server enforcement requirement:** Host API `GET /superadmin/reports/health` must validate authenticated Superadmin JWT/session claims, CSRF/tenant headers, and role authorization server-side. Unauthorized requests return `401` (`error.tsx` / global `@/lib/api` handler) or `403` without exposing tenant metrics.

## 8. State Ownership & Architecture Flow

Unidirectional data flow: `page.tsx` (`Suspense`) -> `SuperadminAnalyticsReportsHealthMain` -> `useSuperadminAnalyticsReportsHealthPage` (+ `useSuperadminAnalyticsReportsHealthSearchDebounce`) -> `superadminReportsHealthApi.fetchHealthReports` -> `@/lib/api`. URL filter parameters are owned by `@/hooks/useUrlState`. Zero Zustand stores needed.

## 9. Offline, Loading, Empty, and Error States

- **Route loading:** `loading.tsx` and `SuperadminAnalyticsReportsHealthPageSuspenseSkeleton.tsx` render semantic `bg-skeleton-base` placeholders (`aria-busy="true"`).
- **Empty state:** `SuperadminAnalyticsReportsHealthEmptyState` (`role="status"`).
- **Query & runtime errors:** `useSuperadminAnalyticsReportsHealthPage` throws `SuperadminAnalyticsReportsHealthDomainError` for `4xx` responses; `sanitizeSuperadminAnalyticsReportsHealthMessage` / `resolveSuperadminAnalyticsReportsHealthFeedback` masks `5xx`, empty, and SQL/ORM/stack-trace strings with localized `ui.reports_could_not_be_loaded_56a2a15d` while preserving safe `4xx` domain messages.

## 10. Security and PII Rules (Data Masking & Guards)

| Field | Classification | Protection / UI Handling |
|---|---|---|
| `id` | Internal Tenant ID | Key-only (`row.id`), never persisted to `localStorage` |
| `gymName`, `plan` | Organization / Plan Metadata | Rendered safely as plain text via `displayValue()` |
| `score`, `grade`, `memberCount`, `featureUsage`, `supportTickets` | Aggregated Tenant Telemetry | Validated by Zod (`TenantHealthScoreSchema`); numeric formatting via `Intl.NumberFormat` |
| `paymentHealth`, `lastLogin` | Aggregate Billing & Activity Standing | Formatted via `date-fns`; zero owner phone/email/PAN/Aadhaar PII fetched or logged |
| `error.digest` / `error.name` | Telemetry | Only non-PII `digest` & `name` passed to `@/lib/logger` |

## 11. Accessibility Requirements (A11y)

- Single `<h1>`, `<caption className="sr-only">`, `<th scope="col">`, and `<th scope="row">` cells.
- All controls meet `min-h-11` (`44px`), visible `focus-visible:ring-focus-ring`, uniform Lucide icons (`size={18} strokeWidth={2}` with `aria-hidden="true"`), and `motion-safe:` animations.

## 12. Background Tasks & Realtime Events

None required for on-demand tabular health scoring (`GET /superadmin/reports/health`).

## 13. Feature Flags & Tenant Settings

No local feature flags declared; visibility follows Superadmin navigation shell.

## 14. Cache Invalidation & Consistency

Filter/date changes produce deterministic `SUPERADMIN_ANALYTICS_REPORTS_HEALTH_QUERY_KEYS.list(params)` cache keys; manual Retry invokes `query.refetch()`. Logout/401 triggers host-wide `queryClient.clear()`.

## 15. Migration, Rollback & Edge Cases (AI Warnings)

- Invalid `startDate`/`endDate` or inverted bounds (`startDate > endDate`) normalize safely to empty strings; fallback preset is `THIS_MONTH`.
- `formatSuperadminAnalyticsReportsHealthDate` parses ISO timestamps safely via `date-fns` `parseISO`, returning `'—'` on missing/invalid timestamps.

## 16. Test Coverage Map & Quality Gates

- Inventory: `45` total files, `24` business source files (`components/hooks/api/constants/types/schemas/utils`; `<= 25`, **NO SPLIT**), `4` Vitest test files (`12/12` tests).
- `tests/SuperadminAnalyticsReportsHealthMainContract.test.ts` — verifies strict 1:1 `REPORT: '/superadmin/reports/health'` and zero sibling API keys (Rule 11).
- `tests/hooks/useSuperadminAnalyticsReportsHealthPage.test.tsx` — verifies URL parameter pass-through, `scopedList` query key, cross-scope `placeholderData` isolation, ascending sort immutability, 4xx vs 5xx error classification, and 300ms search debounce.
- `tests/components/SuperadminAnalyticsReportsHealthMain.test.tsx` — verifies heading, navigation link, filter controls, loading, safe 4xx vs masked SQL/5xx retry, empty state, and localized Hindi rendering (`स्वास्थ्य`, `रिपोर्ट केंद्र`, `निर्यात हो रहा है…`).
- `tests/SuperadminAnalyticsReportsHealthDevelopmentScenarios.test.ts` — verifies MSW `ACTIVE`, `EMPTY`, `SERVER_500`, `UNAUTHORIZED` handlers using `StatusCodes`.

## 17. Architecture Exceptions (ADRs)

Zero cross-submodule exceptions. Host dependencies are limited to `@/lib/api`, `@/lib/usePermissions`, `@/lib/logger`, `@/lib/display_value`, `@/hooks/useUrlState`, and `@/components/ui/SearchableDropdown`, all declared 1:1 in `contracts/host-stubs.d.ts` (`6/7` budget).

## 18. Known Contract Gaps & Bug Log

Host runtime browser authentication (cookies/CSRF), OpenAPI specs, and live backend `/superadmin/reports/health` data assertions remain absent/open (browser verification waived by user; `X = 0/35`). Shared `superadmin_analytics_reports` locale namespace with B17 (`analytics_reports_center`) and B18 (`analytics_reports_cancellations`) remains aligned until a coordinated sibling rename.

## 19. Rule Compliance Checklist

Gates 1–8 and Web Frontend Rule 11 verified: zero production mock leakage, strict 1:1 URL config, Zod envelope + DTO validation, snake_case 1-level hierarchy, semantic `globals.css` tokens, `<768px` mobile card stack + desktop table, EN/HI `104/104` key parity, ESLint `0` warnings, Vitest pass, and TypeScript `0` errors.

## 20. Standalone Run, Mock & Test Harness

- **Unit/RTL Harness:** `tests/harness/SuperadminAnalyticsReportsHealthHarness.tsx`
- **MSW Node Server:** `tests/harness/bootstrap.ts` (`analytics_reports_healthMockServer`)
- **Dev Browser Harness:** `tests/harness/SuperadminAnalyticsReportsHealthDevelopmentHarness.tsx` (supports `ACTIVE`, `EMPTY`, `SERVER_500`, `TIMEOUT`, `UNAUTHORIZED`)
- **Commands:**
  - `npx vitest run src/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/tests`
  - `npx eslint "src/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/**/*.{ts,tsx}"`
  - `npx tsc --noEmit`
  - `npm run i18n:merge`

## 21. Module Portability & Host Integration Guide

Copy `src/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/` intact. Register `locales/analytics_reports_health_{en,hi}.json` in `src/i18n/messages*.ts`. Host supplies `@/lib/api`, `@/lib/logger`, `@/lib/display_value`, `@/hooks/useUrlState`, `@/components/ui/SearchableDropdown`, `next-intl`, TanStack Query v5 provider, and Tailwind `@theme inline` CSS tokens (`globals.css`).

## 22. Deliverables & Version History

- **v19 (Enterprise Audit & Repair):** Enforced Rule 11 1:1 `/superadmin/reports/health` ownership (purged sibling `/revenue`, `/cancellations`, `/export-data` schemas, APIs, mocks, and constants), added `not-found.tsx`, `PageSuspenseSkeleton`, `SectionError`, `SectionErrorBoundary`, full URL-synced filter bar (`preset`, `startDate`, `endDate`, debounced `search`, `planFilter`), dual `<768px` mobile cards + desktop table, layered 4xx/5xx error handling, clean semantic tokens, component & hook unit tests, and mobile viewport E2E check.
- **Backend Parity Note (Unit 08 — 2026-12-23):** Live `GET /api/v1/superadmin/reports/health` implemented in `backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health` (`MASTER_DB` read-only, 5 independent `LATERAL` subqueries, transparent `40/25/20/15` weighted score, date bounds scope `platform_usage_meters` so dormant gyms stay visible, `HEALTH_MAX_ROWS=500`, PII-free `?format=rag`).
