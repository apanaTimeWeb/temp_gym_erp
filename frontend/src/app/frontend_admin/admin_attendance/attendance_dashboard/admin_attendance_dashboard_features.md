---
feature: "attendance_dashboard"
owner_role: "admin"
module_version: 26
api_contract_source: "enterprise-audit-repair"
last_verified_date: "2026-12-21"
documentation_status: "current"
portability_score: "7/8 (Standalone Vitest+MSW verified; live backend/browser E2E pending host runtime)"
---

# Attendance Dashboard — Canonical Feature Contract

## 1. Scope and Non-Scope

The Admin Attendance Dashboard module provides authorized administrators with:
1. Date-, branch-, status-, and search-aware monitoring of Member attendance KPIs, 7-day trend analytics (ApexCharts), and paginated member check-in records.
2. Operational Staff & Manager daily attendance logs with interactive KPI status filtering, server-backed roster options, RHF v7 + Zod manual punch creation (`POST`), and double-confirmed punch adjustment (`PATCH`).

**Owned artifacts:** local route entries (`page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`), `config/admin_attendance_dashboard.url_config.ts`, UI components, hooks, API clients, schemas/types, module Zustand UI store, MSW fixtures/handlers/scenarios, EN/HI locales, and co-located Vitest+RTL tests.

**Non-scope:** global host layout/providers, backend RBAC/tenant isolation enforcement (`BACKEND_ENFORCEMENT_REQUIRED_NOT_VERIFIABLE_FROM_FRONTEND`), and cross-domain navigation implementations.

## 2. Screen Inventory

| Route | Entry | Main view |
|---|---|---|
| `/frontend_admin/admin_attendance/attendance_dashboard` | `page.tsx` | `components/main_view/AdminAttendanceDashboardMain.tsx` (Member Attendance + Staff & Manager Attendance views + Manual/Adjust Punch modals) |

## 3. Navigation Contract

- **URL Config:** `config/admin_attendance_dashboard.url_config.ts` (exports ONLY `ADMIN_ATTENDANCE_DASHBOARD_ROUTES` and `ADMIN_ATTENDANCE_DASHBOARD_API`)
- **Routes:**
  - `ROOT`: `/frontend_admin/admin_attendance/attendance_dashboard`
  - `DASHBOARD`: `/frontend_admin/admin_dashboard/dashboard_overview`
  - `MEMBERS_DIRECTORY(search)`, `GYMS_BRANCHES_DIRECTORY(search)`, `BILLING_PLANS_CATALOG(search)`, `HR_STAFF_MANAGEMENT(search)`

## 4. API Contract (Rule 11 1:1 Owned Endpoints)

All endpoints belong strictly to the `/admin/attendance/*` backend sub-module prefix and route through `@/lib/api` (`apiFetch<T>`) with Zod boundary validation:

| Operation | Method & Path (`ADMIN_ATTENDANCE_DASHBOARD_API`) | Headers / Schema |
|---|---|---|
| `fetchAttendanceRecords` | `GET /admin/attendance/records` | `z.array(adminAttendanceRecordSchema)` |
| `fetchAttendanceSummary` | `GET /admin/attendance/summary` | `adminAttendanceSummarySchema` |
| `fetchAttendanceTrend` | `GET /admin/attendance/trend` | `z.array(adminAttendanceTrendPointSchema)` |
| `fetchAttendanceBranchReferences` | `GET /admin/attendance/branch-references` | `{ items: BranchReference[] }` |
| `fetchStaffAttendanceRecords` | `GET /admin/attendance/staff-records` | `staffAttendanceListDataSchema` |
| `fetchStaffAttendanceOptions` | `GET /admin/attendance/staff-options` | `z.array(staffReferenceOptionSchema)` |
| `createStaffAttendanceRecord` | `POST /admin/attendance/staff-records` | `Idempotency-Key: UUIDv4`, `staffAttendanceRecordSchema` |
| `updateStaffAttendanceRecord` | `PATCH /admin/attendance/staff-records/:id` | `Idempotency-Key: UUIDv4`, `staffAttendanceRecordSchema` |

## 5. Query Key Registry

`constants/AdminAttendanceDashboardQueryKeys.ts` (`ADMIN_ATTENDANCE_QUERY_KEYS`) scopes all query keys by `AttendanceQueryTenantScope` (`tenantId`, `branchId`, `userId`) so different tenants, branches, or sessions never share cached server data.

## 6. Mutation Inventory

- `hooks/useAdminAttendanceDashboardStaffMutation.ts` — owns `createStaffAttendanceRecord` (`POST`) and `updateStaffAttendanceRecord` (`PATCH`).
- **Idempotency Key Lifecycle:** `Idempotency-Key` (`UUIDv4`) is generated once per `(editingId, dto)` payload intent fingerprint in `useRef`, reused strictly across retries of that exact payload, rotated on payload changes, and cleared on confirmed server success or explicit modal/confirmation cancellation.
- Authoritative server reconciliation triggers `queryClient.invalidateQueries` on `ADMIN_ATTENDANCE_QUERY_KEYS.staffLists(tenantScope)` without retaining unverified optimistic payloads.

## 7. Permissions and Role Rules

- **Frontend Identity & Scope:** `usePermissions()` (`@/lib/usePermissions`) supplies tenant/user session scope (`BACKEND_ENFORCEMENT_REQUIRED_NOT_VERIFIABLE_FROM_FRONTEND`).
- **Destructive / Audit-Critical Confirmation:** Existing staff punch overrides require explicit double confirmation via `AdminAttendanceStaffConfirmModal` before `PATCH` execution.
- **PII Masking:** Member phone numbers in table views are masked via `maskSensitiveData()`.

## 8. State Ownership

- **Server State:** TanStack Query v5 (`keepPreviousData`, `isPending`) for records, summary, trend, branch options, staff records, staff roster options.
- **Client UI State:** `state/useAdminAttendanceDashboardStore.ts` (Zustand) holds transient filter/page/column preferences synced bidirectionally with URL search parameters via `hooks/useAdminAttendanceDashboardUrlQuerySync.ts`. Zero business entity persistence in `localStorage`/`sessionStorage`.

## 9. Offline and Reconnect Behavior

React Query retries failed transient requests cleanly and exposes manual Retry buttons on section error banners. No local offline mutation queue is claimed.

## 10. Security and PII Rules

- Phone numbers masked via `maskSensitiveData()`.
- Backend domain 4xx errors rendered safely as plain text (`dangerouslySetInnerHTML` forbidden); 5xx/network errors fall back to localized `t(...)` copy.
- Diagnostics via `AdminAttendanceDashboardMonitoring` omit PII, tokens, and raw error stacks.

## 11. Accessibility Requirements (WCAG 2.2 AA)

- All interactive buttons/controls enforce `min-h-11` (`44px` touch target), visible `focus-visible:ring-focus-ring`, and keyboard navigation (`Tab`, `Enter`, `Space`, `Escape`, listbox arrow/Home/End).
- Modals trap Escape, manage focus restoration on close, set `aria-modal="true"`, `aria-invalid`, and `aria-describedby` on inline Zod validation errors, and scroll/focus the first invalid field.
- All animations and transitions carry `motion-safe:` prefixes.

## 12. Background Tasks

Debounced search (`hooks/useAdminAttendanceDashboardDebounce.ts`, `300ms`) cleans up pending `setTimeout` handles on unmount.

## 13. Feature Flags

No feature flags required by this leaf.

## 14. Cache Invalidation

Staff create/update mutations invalidate `ADMIN_ATTENDANCE_QUERY_KEYS.staffLists(tenantScope)` on confirmed server success (`onSuccess`).

## 15. Migration and Rollback

Frontend-only refactor preserving canonical route `/frontend_admin/admin_attendance/attendance_dashboard`. Rollback reverts module directory changes cleanly.

## 16. Test Coverage Map

Co-located suites under `tests/`:
- `tests/components/AdminAttendanceDashboardDropdown.test.tsx` (portal `z-40`, keyboard nav, disabled close)
- `tests/components/AdminAttendanceDashboardPagination.test.tsx`
- `tests/components/AdminAttendanceDashboardSectionErrorBoundary.test.tsx` (section render crash isolation & Retry)
- `tests/components/AdminAttendanceStaffManagerTable.test.tsx` (live MSW + RHF+Zod + Confirm + KPI filter + 500 Retry + dirty discard + Hindi locale)
- `tests/hooks/useAdminAttendanceDashboardBranchReference.test.ts`
- `tests/hooks/useAdminAttendanceDashboardDebounce.test.ts`
- `tests/hooks/useAdminAttendanceDashboardLogic.test.ts` (includes scope-switch `placeholderData` non-leak test)
- `tests/hooks/useAdminAttendanceDashboardStaffMutation.test.ts` (idempotency reuse, payload-change rotation, cancel reset)
- `tests/hooks/useAdminAttendanceDashboardUrlSync.test.tsx`
- `tests/scenarios/AdminAttendanceDashboardScenarios.test.ts` (UUID `requestId` & canonical `error` category)
- `tests/schemas/AdminAttendanceDashboardSchemas.test.ts`
- `tests/store/useAdminAttendanceDashboardStore.test.ts`
- `tests/utils/*.test.ts` (includes `null`/`undefined` rejection & valid falsy preservation)

## 17. Architecture Exceptions

None (`0` active exceptions). Note on Rule 11 file count: `attendance_dashboard` currently contains 54 executable business source files across 2 operational workflows (Member Attendance read-only monitoring + Staff & Manager Attendance CRUD/adjust), inflated by 14 small single-purpose `types/` files and copied shell helpers. Because it has 2 (not 3+) independent workflows on a single tabbed route, no forced submodule split was applied; splitting Staff Attendance into a sibling leaf under `admin_attendance/` remains an optional future architecture decision.

## 18. Known Contract Gaps

- Backend repository is not supplied in this workspace; `/admin/attendance/*` endpoints, server-side RBAC, tenant isolation, and `BACKEND_ENFORCEMENT_REQUIRED_NOT_VERIFIABLE_FROM_FRONTEND` cannot be runtime-verified here.
- `playwright_E2E/frontend_admin_e2e/admin_attendance/attendance_dashboard/` does not exist yet (browser runtime E2E deferred).
- `src/lib/adminMockHandlers.ts` imports `MOCK_ADMIN_ATTENDANCE_RECORDS_EXPANDED` and `MOCK_ADMIN_ATTENDANCE_SUMMARY` from this leaf's `mocks/fixtures/` (existing host coupling, kept intact without touching unrelated host files).
- Legacy file naming (`AdminAttendanceDashboard*.ts` PascalCase inside `types/`, `constants/`, `schemas/`, `utils/`, and `constants/AdminAttendanceDashboardQueryKeys.ts`) preserved temporarily where renaming would churn all 80+ internal references; documented for clean-break migration.
- Host `src/components/ui/CopyButton.tsx` uses 24px `min-h-6`/`min-w-6` and `size={13}` (outside this submodule's write boundary).

## 19. Rule Compliance Checklist

Source-verified on 2026-12-21 via `vitest` (18 test files), `eslint`, `tsc --noEmit`, and `npm run i18n:merge`. Live browser/backend/Playwright checks remain `DEFERRED_TO_HOST_RUNTIME`.

## 20. Standalone Run, Mock & Test Harness

- Harness: `tests/harness/AdminAttendanceDashboardHarness.tsx` + `tests/harness/bootstrap.ts`
- Run unit/integration tests: `npx vitest run src/app/frontend_admin/admin_attendance/attendance_dashboard`

## 21. Module Portability & Host Integration Guide

1. Copy `frontend_admin/admin_attendance/attendance_dashboard/` standalone.
2. Host provides `@/lib/api`, `@/lib/usePermissions`, `@/lib/display_value`, `@/components/ui/CopyButton`, `next-intl`, `@tanstack/react-query`, `sonner`, and `globals.css` semantic `@theme inline` tokens (`contracts/host-stubs.d.ts` aligned 1:1 with `src/lib/api.ts`).
3. All shared fallback/pagination/dropdown/not-found/skeleton/section-error UI strings live locally under `attendance.shared.*` inside `locales/admin_attendance_dashboard_{en,hi}.json`.

## 22. Deliverables & Version History

| Version | Date | Summary |
|---|---|---|
| v26 | 2026-12-21 | Sequential deep audit & repair: fixed scope-leak `placeholderData`, payload-fingerprinted UUIDv4 idempotency rotation + cancel reset, `data: null/undefined` success envelope rejection, UUID `requestId` + `error` field symmetry in MSW/scenarios, summary mock `dateRange` bug, `host-stubs.d.ts` 1:1 parity with `src/lib/api.ts`, `document.body` `z-40` portal dropdown with viewport clamping/flip, modal Tab focus trap/scroll lock/restore/local date/DOM-order invalid focus/dirty discard prompt, `max-h-dialog-mobile` + explicit props, section-level Error Boundaries, standalone EN/HI `attendance.shared.*` keys, WCAG tablist keyboard navigation, `role`/`shift` error bindings, branch/roster failure retries, unique sort `data-testid`s, Clear Filters CTA, KPI `line-clamp-2`, renamed `useAdminAttendanceDashboardUrlQuerySync`, and added regression tests. |
| v25 | 2026-12-18 | Enforced Rule 11 1:1 owned API endpoints, eliminated `PREDEFINED_STAFF_MEMBERS`/`INITIAL_STAFF_ATTENDANCE` mock leakage, wired live staff attendance queries + RHF v7/Zod modal + double confirmation + UUIDv4 idempotency + tenant-scoped query keys, replaced hardcoded hex/rgba/arbitrary tokens with `@theme inline` semantic tokens, added EN/HI locales & live MSW behavioral tests. |
