---
schema_version: "2.11"
role: trainer
domain: trainer_operations
submodule: operations_member_attendance
mode: B_AUDIT_REPAIR
baseline: frontend-trainer-v19.zip
status: SOURCE_REPAIRED_V20_RUNTIME_NOT_VERIFIED
source: frontend-trainer-v8-PARTIAL-rbg30.zip
---

# Trainer Operations Member Attendance — Autonomous Feature Contract

## 1. Purpose
Member attendance records and marking. Preserves existing implementation from `trainer_attendance/`.

## 2. Owners and Scope
Owner: `src/app/frontend_trainer/trainer_operations/operations_member_attendance/`. No child feature-submodule. Route entries and code live inside this leaf.

## 3. User Stories
- As an authenticated trainer, review member-attendance KPIs and records; use the member toolbar filters/search, sortable table headings, and pagination to inspect the member record list.
- Use the member-attendance modal to record the documented attendance action for the selected member; the canonical member view does not expose trainer self check-in/check-out controls. Mutations carry idempotency keys and refresh the owning attendance queries.
- Show the module's loading, empty, not-found, and error feedback; preserve the selected view and filter state when refreshing or recovering from a failed request.

## 4. Routes and Navigation
Canonical UI route: `/frontend_trainer/trainer_operations/operations_member_attendance`. This leaf owns the route entry and is listed in `CANONICAL_ROUTE_MANIFEST.json`. No removed legacy `/trainer/...` UI route or compatibility adapter is shipped or claimed by this role archive. Host menus, bookmarks, and authentication callbacks must target the canonical route; any inbound redirect is a separate host-owned decision and is not asserted here. Backend `/trainer/...` API endpoints are independent contracts and remain unchanged.

## 5. Entities and Aggregate
Only source-declared entity/DTO schemas from `schemas/TrainerOperationsMemberAttendanceAttendanceDomainSchemas.ts, schemas/TrainerOperationsMemberAttendanceAttendanceFormSchema.ts` are authoritative.

## 6. Permissions and Tenant Boundary
Host `TrainerInfrastructureRoleGuard` and backend authorization remain in force. Tenant authority requires host/API confirmation; never fabricate role grants.

## 7. API Contracts
API file evidence: api/TrainerOperationsMemberAttendanceAttendanceApi.ts. Owning URL config: `config/trainer_operations_member_attendance.url_config.ts`. Never create guessed endpoints.

## 8. Types and Response Shapes
TypeScript entity contracts retained from legacy code under `types/`; runtime Zod sources retained under `schemas/` where present.

## 9. Data Queries and Cache
TanStack Query v5 owns server state; client-only UI state remains module-local. Required UI helpers were copied into this leaf; no direct role-wide infrastructure or sibling business imports remain in the canonical leaf.

## 10. URL and Filter State
Canonical route: `/frontend_trainer/trainer_operations/operations_member_attendance`. Query parameters are limited to those defined in this leaf’s URL config and documented above; host navigation should link to this canonical route. Host redirects are outside the supplied role archive and are not implied by this feature contract.

## 11. UI Composition
Real component sources: TrainerOperationsMemberAttendanceAttendanceEmptyState.tsx, TrainerOperationsMemberAttendanceAttendanceKPIs.tsx, TrainerOperationsMemberAttendanceAttendanceLoadingSkeleton.tsx, TrainerOperationsMemberAttendanceAttendanceMain.tsx, TrainerOperationsMemberAttendanceAttendanceMembersView.tsx, TrainerOperationsMemberAttendanceAttendanceModal.tsx, TrainerOperationsMemberAttendanceAttendanceMyAttendanceCalendar.tsx, TrainerOperationsMemberAttendanceAttendanceMyAttendanceSummaryView.tsx, TrainerOperationsMemberAttendanceAttendanceMyAttendanceView.tsx, TrainerOperationsMemberAttendanceAttendanceNotFoundView.tsx, TrainerOperationsMemberAttendanceAttendanceSortableHeader.tsx, TrainerOperationsMemberAttendanceAttendanceSummaryCard.tsx, TrainerOperationsMemberAttendanceAttendanceTable.tsx, TrainerOperationsMemberAttendanceAttendanceToolbar.tsx.

## 12. Forms and Validation
Preserve existing RHF/Zod workflows where found; backend 400 mapping requires verified host API behavior. No feature removal.

## 13. Actions and Mutations
Actions from source API/hooks remain; mutation idempotency expected and must be verified with host transport in integration.

## 14. Loading Empty Error and Not Found
Leaf `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx` exist; UI-level error/empty handling inherited where implemented.

## 15. Accessibility and Responsive
Semantic Tailwind tokens, keyboard/focus rules, ≥44px touch targets and WCAG 2.2 AA required; full assistive/browser audit pending.

## 16. Localization and Formatting
Existing EN/HI locale resources copied when supplied. Host namespace registration needs confirmation.

## 17. Security Privacy and Logging
Do not persist business data in localStorage or leak auth/tenant/PII; isolated security scan required before release.

## 18. Tests and Regressions
Tests in leaf: tests/useTrainerOperationsMemberAttendanceAttendanceStore.test.ts, tests/TrainerOperationsMemberAttendanceAttendanceRouteStates.test.tsx, tests/TrainerOperationsMemberAttendanceAttendanceDisplayFormatters.test.ts, tests/useTrainerOperationsMemberAttendanceAttendanceQuery.test.ts, tests/TrainerOperationsMemberAttendanceAttendanceCalendarUtils.test.ts, tests/TrainerOperationsMemberAttendanceAttendanceMockHandlers.test.ts, tests/TrainerOperationsMemberAttendanceAttendanceMyAttendanceCalendar.test.tsx, tests/useTrainerOperationsMemberAttendanceAttendanceFilters.test.ts, tests/TrainerOperationsMemberAttendanceAttendanceViewUrlUtils.test.ts, tests/useTrainerOperationsMemberAttendanceAttendanceMutations.test.ts, tests/useTrainerOperationsMemberAttendanceAttendanceMain.test.ts, tests/TrainerOperationsMemberAttendanceAttendanceModal.test.tsx, tests/TrainerOperationsMemberAttendanceAttendanceDomainSchemas.test.ts, tests/TrainerOperationsMemberAttendanceAttendanceApiBehavior.test.ts; new Playwright routing tests included at role ZIP level. Execution not claimed.

## 19. Dependency Manifest and Boundary
No sibling-leaf or role-wide infrastructure imports are present in this canonical leaf per v11 static dependency scan. Host API, authorization, locale aggregation and runtime integration still require verification.

### Post-v10 isolated primitive ownership (source-verified)
This submodule owns its copied generic UI/hooks/types dependencies under its local `components/`, `hooks/`, `api/`, `schemas/`, `state/`, `types/` and `utils/` folders. These are WET-local copies of the formerly role-wide `trainer_infrastructure` helpers. Other business leaves are not imported. Where local confirmation or realtime hooks are consumed, a route-local `layout.tsx` provides matching contexts; the role shell retains shared contexts for canonical role navigation; no legacy UI route adapter is claimed. This is a source-verified dependency claim, NOT a standalone TypeScript or browser-runtime pass. Backend business operations and URL config are retained from v10. Host package/API/auth/tenant integration remains not verified.

## 20. Standalone Run and Mock Harness

Canonical module-owned scenario registry: `mocks/scenarios/trainer_operations_operations_member_attendance.scenarios.ts`. It exposes `ACTIVE_RECORDS`, `EMPTY_DATA`, `SERVER_500_ERROR`, `NETWORK_TIMEOUT` (15,000 ms), `UNAUTHORIZED_401`, and `FORBIDDEN_403`; the harness bootstrap re-exports its typed factory. Apply one handler to the module's existing MSW server using the leaf's existing GET URL and a schema-shaped fixture. Runtime execution remains `DEFERRED_TO_HOST_RUNTIME` because this source package intentionally excludes the host dependency manifest and installed runner.

`tests/harness/bootstrap.ts` and `contracts/host-stubs.d.ts` exist. Standalone compilation is NOT VERIFIED until installing an isolated npm harness and running tests.

## 21. Portability Guide
Copy only this leaf into a compatible Next.js App Router host; map @/* to src/*; wire approved API, auth, i18n, MSW and logger adapters. Run `npm ci`, `tsc --noEmit`, `vitest run`, Playwright and `npm run build`.

## 22. Verification and Definition of Done
RBG 35–39 source migration staged. Static syntax/import/sibling checks run separately and linked in delivery manifest. Full host typecheck, tests, auth and WCAG remain NOT_VERIFIED.

## Post-v9 Source Closure — v10
Canonical Member Attendance uses `forcedTab: MEMBERS`, only the member record table, mark-attendance modal and a dedicated toolbar with 350ms URL-search debounce. No self attendance controls. No combined legacy UI route is shipped.
Primary dedicated screen: `components/TrainerOperationsMemberAttendanceMembersMain.tsx`. The canonical route renders this leaf-owned capability; no legacy multi-tab UI route adapter is shipped. Strict role-infrastructure isolation and host runtime tests remain outstanding; do NOT mark release-complete.

### V12 localization ownership verification
Both English and Hindi leaf resources include verbatim `TRAINER_INFRASTRUCTURE` and `TRAINER_SHELL` namespaces from the supplied role locale source. This supports standalone translation resolution; host `next-intl` locale aggregation is still NOT_VERIFIED.

### v15 — Deterministic mutation mock replay

The module-owned MSW mutation handlers replay successful responses scoped by HTTP method, URL and supplied `Idempotency-Key`. Parallel requests with the same key share one in-flight result; failed responses can be retried; requests without a key retain the original mock behavior. The implementation is self-contained in `mocks/utils/TrainerOperationsMemberAttendanceIdempotentMockResponse.ts`, with an exported reset function for isolated tests. Backend API URL contracts and response shapes are unchanged. This is offline mock behavior only, not a claim about backend idempotency enforcement.

## URL Constant Ownership and Alias Map

This leaf participates in the **Attendance URL constants** family. The owning leaf is `operations_member_attendance`; the sibling leaf is `operations_trainer_attendance`. The duplicate exported identifiers are module-local URL-config declarations, not a shared cross-leaf runtime API. This map records semantic ownership only; it does not create new exports or change endpoint values.

| Concern | Canonical owner | Sibling leaf | Preserved values |
|---|---|---|---|
| UI routes | `operations_member_attendance` | `operations_trainer_attendance` | `/frontend_trainer/trainer_operations/operations_member_attendance; /frontend_trainer/trainer_operations/operations_trainer_attendance` |
| Backend API paths | `operations_member_attendance` | `operations_trainer_attendance` | `/trainer/attendance; /trainer/trainer_attendance/*` |

All UI navigation targets the canonical `/frontend_trainer/...` routes above. The `/trainer/...` values in the backend row are API contracts, not public UI routes, and remain byte-for-byte unchanged. No route restoration, redirect, endpoint rename, or backend contract change is included in this documentation repair.

## V20 Final Source Repair Addendum — 2026-11-01

- Approved source repair groups RBG 1–18 are complete. The global TSX inventory contains zero `focus-visible:ring-primary` occurrences; the dedicated `focus-visible:ring-focus-ring` token is used for focus indicators.
- This leaf includes its module-owned typed MSW scenario registry, registration test, accessible scenario selector, and isolated QueryClient/MSW harness. The harness accepts host-owned session/theme providers instead of inventing host auth or theme behavior.
- The role-wide static source sweep completed with zero TypeScript/TSX syntax parse diagnostics. This leaf's semantic typecheck, Vitest execution, browser/Playwright, accessibility, responsive, backend authorization, and tenant-isolation checks remain `DEFERRED_TO_HOST_RUNTIME` because those host services/configurations are not part of this feature source archive.
- Open external blockers remain ISSUE-005 (Members route documentation conflict) and ISSUE-033 (Earnings pagination response contract); they do not change this leaf's local route or API contracts.
- This feature folder is a portable source module, not a standalone Next.js host application. See the role-root `INTEGRATION_GUIDE.md` for the precise host contracts and release qualifications.

## Unit 15 Audit & Repair Addendum
- **Gate 11 File Count Assessment:** `BIZ_NON_INFRA=50`, `INFRA_WET=32`, `TOTAL_FILES=123` (split candidate logged because business file count exceeds 25; no unauthorized structural split performed without approval).
- **Verified API Contract Gaps (`CONTRACT_MISSING`):**
  - `config/trainer_operations_member_attendance.url_config.ts` mixes `/trainer/attendance` with `/trainer/trainer_attendance/stats`, `/trainer/trainer_attendance/members-basic`, `/trainer/trainer_attendance/today-stats`, and `/trainer/trainer_attendance/checkout/:id`.
  - Host `src/lib/toast.ts` is absent, `src/config/env.ts` lacks Zod runtime validation, `usePermissions().can()` fails closed, and `getUser()` returns `null` in the current stubbed host.
- **Unit 15 Source Fixes Completed:**
  - Removed `5×` double-wrapped `apiFetch<ApiResponse<unknown>>` in `TrainerOperationsMemberAttendanceAttendanceApi.ts`; introduced typed `TrainerOperationsMemberAttendanceApiError` and `StatusCodes`.
  - Gated `TrainerInfrastructureUserSafeError` strictly on `instanceof TrainerOperationsMemberAttendanceApiError`.
  - Deterministic query scope (`{ tenantId: 'no-tenant', branchId: 'all', userId: 'anon' }`) in `QueryScope.ts` and `AttendanceQueryKeys.ts`.
  - Aligned `contracts/host-stubs.d.ts` 1:1 with host `@/lib/api`, `@/lib/session_identity`, `@/config/env`, `@/lib/logger`, `@/lib/display_value`, and `@/components/ui/CopyButton`.
  - Added `TrainerOperationsMemberAttendanceSafetyUtils.ts` (`sanitizeMemberAttendanceCsvCell`) and wired it into both `MembersMain.tsx` and `AttendanceMain.tsx` CSV exports.
  - Added `TrainerOperationsMemberAttendanceSectionErrorBoundary.tsx` isolating KPIs, QuickMark, Summary, and main views independently.
  - Added `maxLength` guards (`120` search/filter, `500` notes + Zod `.trim().max(500)`), `handleInvalid` focus + safe `scrollIntoView` guard in `AttendanceModal.tsx`, and removed unsafe non-null assertions in `AttendanceTable.tsx`, `QuickMark.tsx`, `ConfirmModal.tsx`, and `SearchableDropdown.tsx`.
  - Replaced magic HTTP numbers with `StatusCodes` / `TRAINER_ATTENDANCE_HTTP_STATUS_CODES`, added `error: string` to scenario envelopes, and added 3 matching EN/HI keys under `TRAINER_ATTENDANCE`.
  - Added `tests/TrainerOperationsMemberAttendanceSecurityAndSafety.test.tsx` covering CSV formula neutralization, safe error gating, deterministic scope normalization, section error boundary recovery, and Hindi MSW rendering.
  - Normalized Tailwind v4 semantic tokens, z-index (`z-10`/`z-30`/`z-40`), 44×44px touch targets, `motion-reduce:hidden` spinners, and deduplicated `trainer_operations_member_attendance_theme_contract.md`.
- **Host Runtime Deferred:** Live backend DTOs/403/CSRF, 7-width responsive layout, dark/light contrast, `axe-core`, `next build` CWV, and Playwright E2E execution remain `DEFERRED_TO_HOST_RUNTIME`.

## Unit 15 Combined FE+BE Audit & Repair Addendum — 2026-12-29

- Resolved `SOURCE_CONFLICT` with Unit 16 (`operations_trainer_attendance`): switched all 5 routes in `config/trainer_operations_member_attendance.url_config.ts` to the true 1:1 non-colliding BE prefix `/api/v1/trainer/trainer_member_attendance/*`.
- Resolved DB-BE-FE `CONFIG_DRIFT`: tightened `notes` max length from `500` to `300` in `AttendanceFormSchema.ts`, `AttendanceModal.tsx`, and EN/HI `ERR_MA_NOTES_TOO_LONG` locales (matching PG `admin_notes varchar(300)` & `CHK_attend_notes_len`).
- Switched raw `sonner` import in `TrainerOperationsMemberAttendanceuseTrainerInfrastructureFeedback.ts` to `@/lib/toast`.
- Replaced direct `getUser()` calls across `QueryScope.ts`, `AttendanceQuery.ts`, `AttendanceMutations.ts`, `MyAttendanceCalendar.tsx`, and `SummaryCard.tsx` with reactive `useMemberAttendanceQueryScope()` / `usePermissions()`, and added `@/lib/usePermissions` + `@/lib/toast` stubs to `contracts/host-stubs.d.ts`.
- Upgraded `IdempotentMockResponse.ts` and `AttendanceMockHandlers.ts` to canonical Rule 103/98 parity: `400 VALIDATION.DTO.FAILED` with `validationErrors[]` (replacing `422`), `201 Created` on `POST`, `totalPages: 0` when empty, `error` field on all failures, `X-Cache: IDEMPOTENCY_HIT` replay header, and `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH` on fingerprint mismatch.
- Added `*/frontend_auth/auth/token` handler and `@/lib/usePermissions` mocks across unit/MSW test suites (`renderHook()` updated for React hook queries).
