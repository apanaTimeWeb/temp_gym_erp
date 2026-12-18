// RESPONSIBILITY: Documents functional scope, live endpoints, RBAC boundaries, and verification harness for gyms_comparison.
// DATA FLOW: Documentation contract -> Admin Gyms Comparison audit & onboarding.

# Admin Gyms Comparison — Feature Specification

## 1. Feature Overview
Side-by-side multi-branch financial and operational benchmarking across all gym locations owned by the tenant.

## 2. Live Capabilities
- Dynamic KPI highlights (Top Revenue Gym, Most Cost Efficient, Highest Active Members, Capacity Leader) computed directly from live API branch data.
- Multi-branch chip selector enforcing a minimum comparison floor (`2` branches) and URL-synced search/metric filter tabs (`all`, `financial`, `operations`).
- SVG benchmark charts for Monthly Revenue Comparison and Active Members Count.
- Sticky-column side-by-side comparison matrix table with formula-safe CSV export and browser print support.

## 3. Architecture & Routing
- Route: `/frontend_admin/admin_gyms/gyms_comparison` (`page.tsx` Server Component + `AdminGymsComparisonMain.tsx` client view).
- API: `GET /admin/gyms/comparison` (`ADMIN_GYMS_COMPARISON_API.base`) via `@/lib/api` and Zod validation (`comparisonBranchListSchema`).

## 4. Security, RBAC & Data Hygiene
- Server-enforced Admin RBAC and tenant scoping; client cache keyed by `{ tenantId, branchId, role }` via `usePermissions().user`.
- Zero mock data in production bundles; failure envelopes throw `AdminGymsComparisonApiResponseError` surfaced in error UI with retry.
- Public branch metrics only (no PII fields rendered; CSV export escapes spreadsheet formula prefixes).

## 5. Run & Test Harness
- `npx eslint src/app/frontend_admin/admin_gyms/gyms_comparison --max-warnings=0`
- `npx vitest run src/app/frontend_admin/admin_gyms/gyms_comparison`
- `npm run i18n:merge && npx tsc --noEmit`
