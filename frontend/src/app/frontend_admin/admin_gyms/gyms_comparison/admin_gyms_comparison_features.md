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

## 6. Sequential Audit Repair v2 (Unit 29)
- **Physical Tree Note:** Exists physically at `src/app/frontend_admin/admin_gyms/gyms_comparison` (absent from legacy `MODULE_MAP.md`).
- **Line-Ceiling & Cache Safety:** Trimmed `hooks/useAdminGymsComparisonLogic.ts` from 151 lines to <=145 lines (strictly within the 150-line hook ceiling). Added `userId?: string` (`queryKey[4]`) and `isSameGymsComparisonTenantScope` (`queryKey[1..4]`) in `constants/AdminGymsComparisonQueryKeys.ts`, replacing unguarded `keepPreviousData`.
- **Z-Index Ladder & Responsive Matrix:** Fixed `AdminGymsComparisonTable.tsx` sticky header from `z-20`/`z-30` to canonical `z-10`/`z-20`, replaced arbitrary `max-h-[640px]` with `max-h-160`, added `min-w-200`, localized `status_active`/`status_inactive` badges, and added `tabular-nums` across `Table`, `Charts`, and `Kpis`. Replaced `sm:min-w-[180px]` in `Main.tsx` with `sm:min-w-44`.
- **Error Isolation, Loading & 403 Safety:** Added `AdminGymsComparisonSectionErrorBoundary.tsx` wrapping `Kpis`, `Charts`, and `Table`; added shared client `AdminGymsComparisonSkeleton.tsx` (`role="status"`, `aria-busy="true"`, `aria-live="polite"`, `sr-only`) consumed safely by both `loading.tsx` and `Main.tsx`; added `AdminGymsComparisonSafeError.ts` and wired numeric `403` branch into `error.tsx`.
- **Contracts, Tests & i18n:** Updated `contracts/host-stubs.d.ts` to 1:1 parity with `src/lib/api.ts`; updated `AdminGymsComparisonApiAndLogic.test.ts` to use `StatusCodes.SERVICE_UNAVAILABLE`; added 6 EN/HI keys (`66/66` parity); added `AdminGymsComparisonSectionErrorBoundary.test.tsx` and `AdminGymsComparisonSafeError.test.ts`.
- **Verification Scope:** 33 total files / 28 code files / 22 business `.ts`/`.tsx` files; `overLimit: []`. Backend `/admin/gyms/comparison` OpenAPI contract, currency default (`INR`), MSW handler/scenario suite, and Playwright/browser runtime remain pending.

### Unit 29 Deep Integration Parity Repair (2026-12-29)
- Fixed **P0 status badge case mismatch** in `AdminGymsComparisonTable.tsx`: BE emits `'ACTIVE' | 'INACTIVE'`, now normalized with `.toUpperCase()` so active branches render localized Active styling instead of Inactive.
- Fixed **sticky `z-index` ladder** in `AdminGymsComparisonTable.tsx`: `thead th` `z-20→z-10`, all 10 sticky `tbody td` cells dropped `z-10`.
- Derived uniform `activeCurrencyCode` in `useAdminGymsComparisonLogic.ts` and added `currencyCode: 'INR'` to `MOCK_COMPARISON_BRANCHES`.
- Added `tests/AdminGymsComparisonParityAndSticky.test.tsx`.
- **Recorded `SOURCE_CONFLICT`:** FE `formatComparisonCurrency()` treats `revenue`/`expenses` as major units while BE emits integer minor units (`revenueMinor`/`expensesMinor`); left unchanged pending contract alignment decision (zero silent 100× shift).
