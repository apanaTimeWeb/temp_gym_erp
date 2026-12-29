---
schema_version: "2.11"
role: trainer
domain: trainer_operations
submodule: operations_leave_requests
mode: B_AUDIT_REPAIR
baseline: frontend-trainer-v19.zip
status: SOURCE_REPAIRED_V20_RUNTIME_NOT_VERIFIED
source: frontend-trainer-v8-PARTIAL-rbg30.zip
---

# Trainer Operations Leave Requests — Autonomous Feature Contract

## 1. Purpose
Trainer leave requests and submission. Preserves existing implementation from `trainer_schedule/`.

## 2. Owners and Scope
Owner: `src/app/frontend_trainer/trainer_operations/operations_leave_requests/`. No child feature-submodule. Route entries and code live inside this leaf.

## 3. User Stories
- As an authenticated trainer, open the leave-requests route and review the schedule/leave-request data and the dedicated empty/loading surfaces.
- Open the request-leave modal, complete the schema-backed request fields, and submit the request; retain the draft and show validation/server feedback if submission fails.
- Refresh the owning schedule query after a successful request and preserve the existing confirmation/unsaved-change behavior around modal dismissal and navigation. No approval authority or backend permission is inferred by this UI contract.

## 4. Routes and Navigation
Canonical UI route: `/frontend_trainer/trainer_operations/operations_leave_requests`. This leaf owns the route entry and is listed in `CANONICAL_ROUTE_MANIFEST.json`. No removed legacy `/trainer/...` UI route or compatibility adapter is shipped or claimed by this role archive. Host menus, bookmarks, and authentication callbacks must target the canonical route; any inbound redirect is a separate host-owned decision and is not asserted here. Backend `/trainer/...` API endpoints are independent contracts and remain unchanged.

## 5. Entities and Aggregate
Only source-declared entity/DTO schemas from `schemas/TrainerOperationsLeaveRequestsScheduleDomainSchemas.ts` are authoritative.

## 6. Permissions and Tenant Boundary
Host `TrainerInfrastructureRoleGuard` and backend authorization remain in force. Tenant authority requires host/API confirmation; never fabricate role grants.

## 7. API Contracts
API file evidence: api/TrainerOperationsLeaveRequestsScheduleApi.ts. Owning URL config: `config/trainer_operations_leave_requests.url_config.ts`. Never create guessed endpoints.

## 8. Types and Response Shapes
TypeScript entity contracts retained from legacy code under `types/`; runtime Zod sources retained under `schemas/` where present.

## 9. Data Queries and Cache
TanStack Query v5 owns server state; client-only UI state remains module-local. Required UI helpers were copied into this leaf; no direct role-wide infrastructure or sibling business imports remain in the canonical leaf.

## 10. URL and Filter State
Canonical route: `/frontend_trainer/trainer_operations/operations_leave_requests`. Query parameters are limited to those defined in this leaf’s URL config and documented above; host navigation should link to this canonical route. Host redirects are outside the supplied role archive and are not implied by this feature contract.

## 11. UI Composition
Real component sources: TrainerOperationsLeaveRequestsMain.tsx, TrainerOperationsLeaveRequestsScheduleEmptyState.tsx, TrainerOperationsLeaveRequestsScheduleLeaveRequests.tsx, TrainerOperationsLeaveRequestsScheduleLoadingSkeleton.tsx, TrainerOperationsLeaveRequestsScheduleRequestLeaveModal.tsx.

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
Tests in leaf: no pre-existing source test in this isolated leaf; new Playwright routing tests included at role ZIP level. Execution not claimed.

## 19. Dependency Manifest and Boundary
No sibling-leaf or role-wide infrastructure imports are present in this canonical leaf per v11 static dependency scan. Host API, authorization, locale aggregation and runtime integration still require verification.

### Post-v10 isolated primitive ownership (source-verified)
This submodule owns its copied generic UI/hooks/types dependencies under its local `components/`, `hooks/`, `api/`, `schemas/`, `state/`, `types/` and `utils/` folders. These are WET-local copies of the formerly role-wide `trainer_infrastructure` helpers. Other business leaves are not imported. Where local confirmation or realtime hooks are consumed, a route-local `layout.tsx` provides matching contexts; the role shell retains shared contexts for canonical role navigation; no legacy UI route adapter is claimed. This is a source-verified dependency claim, NOT a standalone TypeScript or browser-runtime pass. Backend business operations and URL config are retained from v10. Host package/API/auth/tenant integration remains not verified.

## 20. Standalone Run and Mock Harness

Canonical module-owned scenario registry: `mocks/scenarios/trainer_operations_operations_leave_requests.scenarios.ts`. It exposes `ACTIVE_RECORDS`, `EMPTY_DATA`, `SERVER_500_ERROR`, `NETWORK_TIMEOUT` (15,000 ms), `UNAUTHORIZED_401`, and `FORBIDDEN_403`; the harness bootstrap re-exports its typed factory. Apply one handler to the module's existing MSW server using the leaf's existing GET URL and a schema-shaped fixture. Runtime execution remains `DEFERRED_TO_HOST_RUNTIME` because this source package intentionally excludes the host dependency manifest and installed runner.

`tests/harness/bootstrap.ts` and `contracts/host-stubs.d.ts` exist. Standalone compilation is NOT VERIFIED until installing an isolated npm harness and running tests.


- Module-owned MSW fixtures and handlers are in `mocks/fixtures/` and `mocks/handlers/`; these reproduce the existing verified client-side API contract and keep mutable response state local to this submodule. Mock execution requires the host MSW runtime and is not equivalent to live backend verification.

## 21. Portability Guide
Copy only this leaf into a compatible Next.js App Router host; map @/* to src/*; wire approved API, auth, i18n, MSW and logger adapters. Run `npm ci`, `tsc --noEmit`, `vitest run`, Playwright and `npm run build`.

## 22. Verification and Definition of Done
RBG 40–42 source migration staged. Static syntax/import/sibling checks run separately and linked in delivery manifest. Full host typecheck, tests, auth and WCAG remain NOT_VERIFIED.

### V12 localization ownership verification
Both English and Hindi leaf resources include verbatim `TRAINER_INFRASTRUCTURE` and `TRAINER_SHELL` namespaces from the supplied role locale source. This supports standalone translation resolution; host `next-intl` locale aggregation is still NOT_VERIFIED.

### v15 — Deterministic mutation mock replay

The module-owned MSW mutation handlers replay successful responses scoped by HTTP method, URL and supplied `Idempotency-Key`. Parallel requests with the same key share one in-flight result; failed responses can be retried; requests without a key retain the original mock behavior. The implementation is self-contained in `mocks/utils/TrainerOperationsLeaveRequestsIdempotentMockResponse.ts`, with an exported reset function for isolated tests. Backend API URL contracts and response shapes are unchanged. This is offline mock behavior only, not a claim about backend idempotency enforcement.

## URL Constant Ownership and Alias Map

This leaf participates in the **Schedule URL constants** family. The owning leaf is `operations_weekly_availability`; the sibling leaf is `operations_leave_requests`. The duplicate exported identifiers are module-local URL-config declarations, not a shared cross-leaf runtime API. This map records semantic ownership only; it does not create new exports or change endpoint values.

| Concern | Canonical owner | Sibling leaf | Preserved values |
|---|---|---|---|
| UI routes | `operations_weekly_availability` | `operations_leave_requests` | `/frontend_trainer/trainer_operations/operations_weekly_availability; /frontend_trainer/trainer_operations/operations_leave_requests` |
| Backend API paths | `operations_weekly_availability` | `operations_leave_requests` | `/trainer/schedule; /trainer/trainer_schedule/availability; /trainer/trainer_schedule/leaves` |

All UI navigation targets the canonical `/frontend_trainer/...` routes above. The `/trainer/...` values in the backend row are API contracts, not public UI routes, and remain byte-for-byte unchanged. No route restoration, redirect, endpoint rename, or backend contract change is included in this documentation repair.

## V20 Final Source Repair Addendum — 2026-11-01

- Approved source repair groups RBG 1–18 are complete. The global TSX inventory contains zero `focus-visible:ring-primary` occurrences; the dedicated `focus-visible:ring-focus-ring` token is used for focus indicators.
- This leaf includes its module-owned typed MSW scenario registry, registration test, accessible scenario selector, and isolated QueryClient/MSW harness. The harness accepts host-owned session/theme providers instead of inventing host auth or theme behavior.
- The role-wide static source sweep completed with zero TypeScript/TSX syntax parse diagnostics. This leaf's semantic typecheck, Vitest execution, browser/Playwright, accessibility, responsive, backend authorization, and tenant-isolation checks remain `DEFERRED_TO_HOST_RUNTIME` because those host services/configurations are not part of this feature source archive.
- Open external blockers remain ISSUE-005 (Members route documentation conflict) and ISSUE-033 (Earnings pagination response contract); they do not change this leaf's local route or API contracts.
- This feature folder is a portable source module, not a standalone Next.js host application. See the role-root `INTEGRATION_GUIDE.md` for the precise host contracts and release qualifications.

## Unit 14 Audit & Repair Addendum
- **Gate 11 File Count Assessment:** `BIZ_NON_INFRA=33`, `INFRA_WET=19`, `TOTAL_FILES=72` (split candidate logged because business file count exceeds 25, though no unauthorized structural split was performed without product approval).
- **Verified API Contract Gaps (`CONTRACT_MISSING`):**
  - `config/trainer_operations_leave_requests.url_config.ts` mixes `/trainer/schedule` with `/trainer/trainer_schedule/availability`, `/trainer/trainer_schedule/leaves`, and `/trainer/trainer_schedule/leaves/:id`. Live backend prefix, RBAC enforcement, CSRF headers, and DTO parity require host backend confirmation.
  - Legacy `updateAvailability` remains preserved on `TrainerScheduleApi` for zero feature eviction even though UI editing lives in `operations_weekly_availability`.
  - Host `src/lib/toast.ts` is absent, `src/config/env.ts` lacks Zod runtime validation, `usePermissions().can()` fails closed, and `getUser()` returns `null` in the current stubbed host.
- **Unit 14 Source Fixes Completed:**
  - Removed `4×` double-wrapped `apiFetch<ApiResponse<unknown>>` in `TrainerOperationsLeaveRequestsScheduleApi.ts`; introduced typed `TrainerOperationsLeaveRequestsApiError` and `StatusCodes`.
  - Gated `TrainerInfrastructureUserSafeError` strictly on `instanceof TrainerOperationsLeaveRequestsApiError` so raw `Error.message` cannot leak to UI.
  - Deterministic query scope (`{ tenantId: 'no-tenant', branchId: 'all', userId: 'anon' }`) in `TrainerOperationsLeaveRequestsQueryScope.ts` and `TrainerOperationsLeaveRequestsScheduleQueryKeys.ts`.
  - Aligned `contracts/host-stubs.d.ts` 1:1 with host `@/lib/api`, `@/lib/session_identity`, `@/lib/logger`, `@/lib/display_value`, `@/config/env`, `@/components/ui/*`, and `@/components/ui/CopyButton`.
  - Added `TrainerOperationsLeaveRequestsSafetyUtils.ts`: CSV formula-injection neutralization (`sanitizeLeaveRequestCsvCell`) wired into `LeaveTable.tsx` and safe URL gating (`isSafeLeaveAttachmentUrl`) wired into `QuickViewModal.tsx` and `LeaveExpandedDetails.tsx`.
  - Added `TrainerOperationsLeaveRequestsSectionErrorBoundary.tsx` wrapping KPI cards and the leave table independently in `ScheduleLeaveRequests.tsx`.
  - Added `maxLength` guards (`120` search, `500` reason + Zod `.trim().max(500)`, `2048` attachment URL), `noUncheckedIndexedAccess` guard on `TrainerScheduleDateOnlySchema`, and safe `handleInvalid` focus + `scrollIntoView` guard in `ScheduleRequestLeaveModal.tsx`.
  - Added `error: string` and `StatusCodes` across mock scenarios, handlers, and tests; added 3 matching EN/HI keys under `TRAINER_SCHEDULE`.
  - Added `tests/TrainerOperationsLeaveRequestsSecurityAndSafety.test.tsx` covering CSV sanitization, URL validation, safe error gating, deterministic scope, section error boundary recovery, and Hindi MSW rendering.
  - Normalized Tailwind v4 semantic tokens, elevation z-index (`z-10` sticky header, `z-30` modals/drawers, `z-40` tooltips), 44×44px touch targets, and deduplicated `trainer_operations_leave_requests_theme_contract.md`.
- **Host Runtime Deferred:** Live backend DTOs/403/CSRF, 7-width responsive layout, dark/light contrast, `axe-core`, `next build` CWV, and Playwright E2E execution remain `DEFERRED_TO_HOST_RUNTIME`.

## Gate 10 Reopen Fix Addendum — 2026-12-22

- Replaced short `text-danger`/`text-warning`/`text-primary` with `text-danger-text`/`text-warning-text`/`text-primary-text` in `components/TrainerOperationsLeaveRequestsLeaveKpis.tsx` (line 24).
- Replaced `text-primary` with `text-primary-text` on sort icons in `components/TrainerOperationsLeaveRequestsLeaveTableBody.tsx` (lines 51–52).
- Added `aria-hidden="true"` on decorative `<AlertTriangle>` inside `components/TrainerOperationsLeaveRequestsTrainerInfrastructureConfirmModal.tsx` (line 99).
- Verified `utils/TrainerOperationsLeaveRequestsQueryScope.ts` uses a safe local structural interface (`SessionIdentityLike`) and `contracts/host-stubs.d.ts` aligns 1:1 with host `src/lib/api.ts` / `src/lib/session_identity.ts`.

## Unit 14 Combined FE+BE Audit & Repair Addendum — 2026-12-29

- Added `/api/v1` prefix on all 4 routes in `config/trainer_operations_leave_requests.url_config.ts` (`SCHEDULE`, `AVAILABILITY`, `LEAVES`, `LEAVE(id)`); co-domain ownership documented (`LEAVES`/`LEAVE` owned by BE `operations-leave-requests`, `SCHEDULE`/`AVAILABILITY` owned by BE `operations-weekly-availability`).
- Resolved DB-BE-FE `CONFIG_DRIFT`: tightened `reason` max length from `500` to `300` in `TrainerScheduleCreateLeaveDtoSchema`, `RequestLeaveModal.tsx`, and EN/HI `ERR_LR_REASON_TOO_LONG` locales (matching PG `varchar(300)`).
- Switched raw `sonner` import in `TrainerOperationsLeaveRequestsuseTrainerInfrastructureFeedback.ts` to `@/lib/toast`.
- Replaced direct `getUser()` call in `TrainerOperationsLeaveRequestsQueryScope.ts` with reactive `useLeaveRequestsQueryScope()` backed by `usePermissions()`; updated `useTrainerScheduleQuery` & `useTrainerScheduleMutations`; added `@/lib/usePermissions` and `@/lib/toast` stubs to `contracts/host-stubs.d.ts`.
- Upgraded `TrainerOperationsLeaveRequestsIdempotentMockResponse.ts` and `TrainerScheduleMockHandlers` to canonical Rule 103/98 parity: `400 VALIDATION.DTO.FAILED` with `validationErrors[]` (replacing `422`), `201 Created` on `POST /leaves`, `error` field on all failures, `X-Cache: IDEMPOTENCY_HIT` replay header, and `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH` on fingerprint mismatch.
- Added `*/frontend_auth/auth/token` handler to `defaultHandlers` in both MSW test suites.
