---
schema_version: '2.11'
role: trainer
domain: trainer_members
submodule: members_directory_and_profile
mode: B_AUDIT_REPAIR
baseline: frontend-trainer-v19.zip
status: SOURCE_REPAIRED_V20_RUNTIME_NOT_VERIFIED
contract_source: frontend-trainer-v6-PARTIAL-rbg10.zip
---

# Trainer Members — Directory and Profile

## 1. Purpose

Browse assigned trainer members, view verified member profiles, and manage existing profile assessment/plan assignment interactions.

## 2. Owners and Scope

Owner: `trainer_members/members_directory_and_profile`. This autonomous leaf owns only its documented business capability. Stage: SOURCE_FIX_STAGED_RBG_11_15.

## 3. User Stories
- As an authenticated trainer, search the member directory by the supported name/phone fields, apply status and progress filters, refresh the list, and navigate its paginated results.
- Open a selected member's profile and move among the documented overview, fitness, assessment, progress, workout, diet, attendance, and notes tabs; use the available member/assessment update and diet/workout assignment actions.
- Open the email or WhatsApp message hand-off modal, edit its subject/message, and continue only when the recipient target validates; invalid targets and hand-off failures remain visible. The profile notes tab is an intentional entry surface alongside the dedicated notes route.

## 4. Routes and Navigation
Canonical UI route: `/frontend_trainer/trainer_members/members_directory_and_profile`. This leaf owns the route entry and is listed in `CANONICAL_ROUTE_MANIFEST.json`. No removed legacy `/trainer/...` UI route or compatibility adapter is shipped or claimed by this role archive. Host menus, bookmarks, and authentication callbacks must target the canonical route; any inbound redirect is a separate host-owned decision and is not asserted here. Backend `/trainer/...` API endpoints are independent contracts and remain unchanged.

## 5. Entities and Aggregate

Member entity and profile snapshots validated with TrainerMembersMemberSchema and supporting assessment/diet/workout/attendance schemas.

## 6. Permissions and Tenant Boundary

Only trainer-authorized records may be shown. No tenant or branch context is invented. Server-side permissions, gymId/branchId enforcement, and actual token scopes require host verification.

## 7. API Contracts

Original GET /trainer/members; GET /trainer/trainer_members/:id; GET /trainer/trainer_members/stats; PATCH /trainer/trainer_members/:id; POST /trainer/trainer_members/:id/notes; existing attendance/diet/workout/progress read endpoints remain exactly as source.

## 8. Types and Response Shapes

Contracts mirror the original source TypeScript/Zod declarations. Expected generic ApiResponse<T> host envelope is described in Architecture V1; actual host requestId and error mapping are NOT_VERIFIED.

## 9. Data Queries and Cache

TanStack member query keys, list/detail/profile hooks and mutations migrated to this leaf. Notes remain available as an embedded profile tab while independent /members_trainer_notes workflow is introduced.

## 10. URL and Filter State

Search, page, selected record and view URL state are retained where implemented. Query param handling must not invent backend enum values.

## 11. UI Composition

Semantic Tailwind v4 design tokens only; dedicated components, hooks, schemas, mocks and local state. Original interaction test IDs and canonical leaf boundaries remain preserved.

## 12. Forms and Validation

Member updates/assessment schema, existing idempotency and mapped query invalidations retained. Full 400 field mapping is NOT_VERIFIED.

## 13. Actions and Mutations

No functional control may be removed or replaced with console-only feedback. Existing mutation idempotency and query invalidation are preserved where present.

## 14. Loading Empty Error and Not Found

Canonical leaf page + loading + error + not-found files are physically present; complete browser recovery and offline flow NOT_VERIFIED.

## 15. Accessibility and Responsive

WCAG 2.2 AA, keyboard focus, 44px minimum targets, reduced motion and 320px responsiveness are mandatory. Browser-level assertions remain DEFERRED_TO_HOST_RUNTIME.

## 16. Localization and Formatting

Original EN/HI locale values retained or copied module-locally; host next-intl merge and full message-namespace parity require host integration testing.

## 17. Security Privacy and Logging

Never persist member or plan business entities to localStorage, use unverified backend privileges, log private notes or expose client secrets.

## 18. Tests and Regressions

Original members hooks, types, mocks, and UI tests are retained. Existing Playwright specs remain test artifacts only; route reachability and execution are DEFERRED_TO_HOST_RUNTIME, and no legacy UI adapter is implied.

## 19. Dependency Manifest and Boundary

No imports from sibling members_trainer_notes. Shared trainer_infrastructure imports remain temporary architectural debt until role shell normalization; host library usage remains unverified.

### Post-v10 isolated primitive ownership (source-verified)
This submodule owns its copied generic UI/hooks/types dependencies under its local `components/`, `hooks/`, `api/`, `schemas/`, `state/`, `types/` and `utils/` folders. These are WET-local copies of the formerly role-wide `trainer_infrastructure` helpers. Other business leaves are not imported. Where local confirmation or realtime hooks are consumed, a route-local `layout.tsx` provides matching contexts; the role shell retains shared contexts for canonical role navigation; no legacy UI route adapter is claimed. This is a source-verified dependency claim, NOT a standalone TypeScript or browser-runtime pass. Backend business operations and URL config are retained from v10. Host package/API/auth/tenant integration remains not verified.

## 20. Standalone Run and Mock Harness

Canonical module-owned scenario registry: `mocks/scenarios/trainer_members_members_directory_and_profile.scenarios.ts`. It exposes `ACTIVE_RECORDS`, `EMPTY_DATA`, `SERVER_500_ERROR`, `NETWORK_TIMEOUT` (15,000 ms), `UNAUTHORIZED_401`, and `FORBIDDEN_403`; the harness bootstrap re-exports its typed factory. Apply one handler to the module's existing MSW server using the leaf's existing GET URL and a schema-shaped fixture. Runtime execution remains `DEFERRED_TO_HOST_RUNTIME` because this source package intentionally excludes the host dependency manifest and installed runner.


Legacy mutable Browse/Profile/Attendance MSW handlers and original trainer fixture are now physically module-local under mocks/handlers. Bootstrap at tests/harness/bootstrap.ts.

## 21. Portability Guide

Copy this leaf with its local schemas, UI, mocks, tests, URL config and contracts/host-stubs.d.ts into a compatible Next.js App Router host. Provide approved core infrastructure, next-intl and module-local mock runtime; execute local typecheck, Vitest and Playwright. A runnable isolated test harness is NOT_VERIFIED without installed host dependencies.

## 22. Verification and Definition of Done

Status SOURCE_FIX_STAGED_RBG_11_15 (not certified complete). Static import closure is independently checked. Remaining gates: full typecheck, actual Vitest/Playwright, host API/permission confirmation, design/a11y browser inspection, and all 53 RBG closure verification.

### V12 localization ownership verification
Both English and Hindi leaf resources include verbatim `TRAINER_INFRASTRUCTURE` and `TRAINER_SHELL` namespaces from the supplied role locale source. This supports standalone translation resolution; host `next-intl` locale aggregation is still NOT_VERIFIED.

### v15 — Deterministic mutation mock replay

The module-owned MSW mutation handlers replay successful responses scoped by HTTP method, URL and supplied `Idempotency-Key`. Parallel requests with the same key share one in-flight result; failed responses can be retried; requests without a key retain the original mock behavior. The implementation is self-contained in `mocks/utils/TrainerMembersDirectoryAndProfileIdempotentMockResponse.ts`, with an exported reset function for isolated tests. Backend API URL contracts and response shapes are unchanged. This is offline mock behavior only, not a claim about backend idempotency enforcement.

## Unit 12 Source Audit & Repair Addendum — 2026-12-22

- **Gate 11 File Count & Split Decision:** Baseline `CODE_FILES_EX_TESTS_MOCKS_CONTRACTS=102`, `BIZ_NON_INFRA=64`, `INFRA_WET=30`. This submodule currently houses 3+ substantial operational sub-workflows (Directory & Broadcast, Member Profile tabs [Overview/Fitness/Assessment/Diet/Workout/Attendance/Progress/Notes], and Messaging hand-offs) — **split candidate flagged honestly** (NOT destructively refactored without explicit product approval to avoid breaking URLs/routes/`trainerMockHandlers.ts`!).
- **Key Verified Contract Discrepancies (`CONTRACT_MISSING`):**
  1. `url_config.ts` mixes `/trainer/members` (`BASE`) with `/trainer/trainer_members/*` (`STATS`, `GET_ONE`, `UPDATE`, `NOTES`, `ATTENDANCE`, `BROADCAST`, `DIET_PLANS`, `WORKOUT_PLANS`, `PROGRESS_ENTRIES`).
  2. `ISSUE-005` Members route documentation conflict remains an external contract item.
- **Key Source Repairs Applied:**
  - Removed all 11× `apiFetch<ApiResponse<unknown>>` double-wraps in `api/TrainerMembersDirectoryAndProfileApi.ts`; exported `TrainerMembersApiError` and switched error throws in hooks to typed `TrainerMembersApiError`.
  - Gated `TrainerInfrastructureUserSafeError.ts` strictly on `instanceof TrainerMembersApiError` and eliminated raw `error.message` leak in `BroadcastModal.tsx:115`.
  - Added deterministic `QueryTenantScope` (`tenantId`, `branchId`, `userId`) via `utils/TrainerMembersDirectoryAndProfileQueryScope.ts` + `config/TrainerMembersDirectoryAndProfileQueryKeys.ts`.
  - Added `TrainerMembersDirectoryAndProfileSectionErrorBoundary` wrapping `KPIs`, `Table`, and `ProfileView` in `Content.tsx`.
  - Normalized 91 non-token Tailwind aliases (`text-secondary`→`text-text-secondary`, `text-disabled`→`text-text-disabled`, `border-focus`→`border-border-focus`) across 15 files; replaced `min-w-[540px]`→`min-w-xl` in `ProfileAttendance.tsx`.
  - Fixed z-index layering (`MessageModal`, `ProfileNotes`, `ConfirmModal`: `z-50`→`z-30`; `Table`, `TableDesktop`, `Toolbar`: `z-20`→`z-10`).
  - Added `maxLength={160}`/`maxLength={2000}` on `BroadcastModal`, extracted inline `BroadcastModalProps` to `types/`, updated MSW scenarios/tests to `StatusCodes` + `error` symmetry, aligned `host-stubs.d.ts` 1:1 with host, added 2 matching EN/HI keys, and deduplicated `trainer_members_directory_and_profile_theme_contract.md`.
- **External / Host Gaps Retained:** Backend DTO/RBAC/403/CSRF (`CONTRACT_MISSING`), host `src/lib/toast.ts` absent, `src/config/env.ts` lacks Zod, `usePermissions().can()` fail-closed, `getUser()` returns `null`, `next build` CWV, browser 7-width/`axe-core`/contrast, and live Playwright E2E (`DEFERRED_TO_HOST_RUNTIME`).

## V20 Final Source Repair Addendum — 2026-11-01

- Approved source repair groups RBG 1–18 are complete. The global TSX inventory contains zero `focus-visible:ring-primary` occurrences; the dedicated `focus-visible:ring-focus-ring` token is used for focus indicators.
- This leaf includes its module-owned typed MSW scenario registry, registration test, accessible scenario selector, and isolated QueryClient/MSW harness. The harness accepts host-owned session/theme providers instead of inventing host auth or theme behavior.
- The role-wide static source sweep completed with zero TypeScript/TSX syntax parse diagnostics. This leaf's semantic typecheck, Vitest execution, browser/Playwright, accessibility, responsive, backend authorization, and tenant-isolation checks remain `DEFERRED_TO_HOST_RUNTIME` because those host services/configurations are not part of this feature source archive.
- Open external blockers remain ISSUE-005 (Members route documentation conflict) and ISSUE-033 (Earnings pagination response contract); they do not change this leaf's local route or API contracts.
- This feature folder is a portable source module, not a standalone Next.js host application. See the role-root `INTEGRATION_GUIDE.md` for the precise host contracts and release qualifications.

## Gate 10 Reopen Fix Addendum — 2026-12-22

- Replaced all residual short semantic text tokens (`text-info`, `text-success`, `text-warning`, `text-danger`, `hover:text-danger`) with `text-*-text` / `hover:text-*-text` across all 14 Gate-10-flagged components (`BroadcastModal`, `DailyAdherenceTracker`, `GoalMilestoneTracker`, `MessageModal`, `ProfileAssessment`, `ProfileAttendance`, `ProfileDiet`, `ProfileNotes`, `ProfileOverview`, `ProfileWorkout`, `QuickViewMetrics`, `QuickViewModal`, `Table`, `Toolbar`).
- Replaced `text-primary` / `hover:text-primary` text/icon contrast classes with `text-primary-text` / `hover:text-primary-text` across `NotFoundView`, `ProfileAssessment`, `ProfileDiet`, `ProfileNotes`, `ProfileOverview`, `ProfileProgress`, `ProfileView`, `ProfileWorkout`, `QuickViewMetrics`, `Table`, `TableDesktop`, `TrainerInfrastructureConfirmModal`, and `TrainerInfrastructureSearchableDropdown`.
- Added missing `aria-hidden="true"` on decorative Lucide icons across `EmptyState`, `MessageModal`, `NotFoundView`, `ProfileAssessment`, `ProfileAttendance`, `ProfileDiet`, `ProfileNotes`, `ProfileView`, `ProfileWorkout`, and `TrainerInfrastructureConfirmModal` (kept `aria-label` intact on loading `<Loader2>` in `Table.tsx`).
- Verified `utils/TrainerMembersDirectoryAndProfileQueryScope.ts` uses a safe local structural interface (`TrainerMembersSessionIdentityInput`) and `contracts/host-stubs.d.ts` aligns 1:1 with host `src/lib/api.ts` / `src/lib/session_identity.ts` (no invalid `UserProfile` cast).
- Renamed `config/members_directory_and_profile.url_config.ts` → `config/trainer_members_directory_and_profile.url_config.ts` (Rule 11/84 exact prefix compliance) and updated all 13 import references across Unit 12, `trainer_members/page.tsx`, and `trainer_navigation/config/*`. Localized PAR-Q (`ProfileAssessment.tsx`, +13 EN/HI keys) and meal fallback (`ProfileDiet.tsx`). Remaining external items: `ISSUE-005`, mixed `/trainer/members` vs `/trainer/trainer_members/*`, and Gate 11 split candidate (`>25` files, 3+ workflows).

### Unit 12 Combined FE+BE Parity Repair Addendum — 2026-12-29
- Prefixed all 10 `TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API` endpoints with `/api/v1` and wrapped dynamic `:id` params in `encodeURIComponent(id)` matching BE `@Controller('trainer')` & `@Controller('trainer/trainer_members')` 1:1.
- Replaced raw `sonner` import in `TrainerMembersDirectoryAndProfileuseTrainerInfrastructureFeedback.ts` with `@/lib/toast` and added `@/lib/toast` & `@/lib/usePermissions` to `contracts/host-stubs.d.ts`.
- Added reactive `useTrainerMembersQueryScope()` via `usePermissions()` and wired it across all 4 hooks (`Mutations`, `ProfileQueries`, `Query`, `SelectedMember`).
- Upgraded `replayTrainerMockMutation` with payload fingerprint replay (`X-Cache: IDEMPOTENCY_HIT` & `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`), normalized MSW failure envelopes (`error`, `400 VALIDATION.DTO.FAILED`, `validationErrors[]`), and added `/frontend_auth/auth/token` handler in MSW test servers.
- Remaining honest runtime/contract gaps: Gate 11 split candidate (`>25` files, 3+ workflows — preserved pending product approval); `ISSUE-005`; missing `progress_status`/PAR-Q columns (`CONTRACT_MISSING`); Redis/browser/live E2E checks `DEFERRED_TO_HOST_RUNTIME`.
