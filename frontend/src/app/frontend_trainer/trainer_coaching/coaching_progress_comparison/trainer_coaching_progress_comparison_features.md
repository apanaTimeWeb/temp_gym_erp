---
schema_version: "2.11"
role: trainer
domain: trainer_coaching
submodule: coaching_progress_comparison
mode: B_AUDIT_REPAIR
baseline: frontend-trainer-v19.zip
status: SOURCE_REPAIRED_RUNTIME_DEFERRED
---

# Trainer Coaching — Progress Comparison

## 1. Purpose
Read-only cross-member progress comparison workspace (multi-member checkbox selector, ApexCharts grouped bar chart across metrics, sortable desktop table + mobile card stack, QuickView modal, and formula-safe CSV export).

## 2. Owners and Scope
Owner: `src/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/`.
Mirrored E2E spec: `playwright_E2E/frontend_trainer_e2e/trainer_coaching/coaching_progress_comparison/coaching_progress_comparison.spec.ts`.

### Gate 11 Five-Gate Classification
- (a) Independent route/URL: Yes (`/frontend_trainer/trainer_coaching/coaching_progress_comparison`).
- (b) Independent state/lifecycle: Yes (TanStack Query v5 keys scoped by `{ tenantId, branchId, userId }` + local Zustand UI selection state).
- (c) Counted executable business files: 41 non-infra files (plus 17 WET-isolated infra primitive copies; route stubs, docs, config, contracts, locales, fixtures/handlers/scenarios, tests excluded).
- (d) Independently testable: Yes (8 Vitest files + isolated MSW scenario harness).
- (e) Backend entity lifecycle & 1:1 API contract: Yes (`/api/v1/trainer/trainer_progress_comparison/{members,snapshots}`; 1:1 BE owner `coaching-progress-comparison` verified).
- **Split decision:** Keep cohesive — the active route is a single read-only comparison workflow. Dormant individual-entry artifacts (`ProgressTrackingModal`, `useTrainerProgressTrackingMain`, `useTrainerProgressTrackingMutations`) remain preserved under Zero Feature Eviction while individual CRUD lives in sibling `coaching_individual_progress`.

## 3. User Stories
- Select 2 to max comparison members via searchable checkbox selector with quick select/clear controls.
- Switch comparison metrics on the ApexCharts grouped bar chart and inspect side-by-side deltas in the sortable table or mobile card stack.
- Open member QuickView modal, export formula-safe CSV (`sanitizeCsvCell`), and recover cleanly from section/API errors via Retry.

## 4. Routes and Navigation
Canonical UI route: `/frontend_trainer/trainer_coaching/coaching_progress_comparison`.

## 5. Entities and Aggregate
`TrainerProgressTrackingProgressEntry`, `TrainerProgressTrackingProgressSummary`, `TrainerProgressTrackingProgressMemberBasic`, `TrainerProgressTrackingComparisonMemberSnapshot`, `TrainerProgressQueryTenantScope`.

## 6. Permissions and Tenant Boundary
Backend RBAC (`@Roles(UserRole.TRAINER)`) and dual-layer tenant isolation (`gym_id`, `branch_id`, `pt_assignments` ownership, zero `medical_notes_encrypted` selection) are enforced in `coaching-progress-comparison`. Frontend query keys use reactive `useComparisonQueryScope()` (via `@/lib/usePermissions`) under the isolated `'trainer_progress_comparison'` namespace.

## 7. API Contracts
Owned strictly by `config/trainer_coaching_progress_comparison.url_config.ts` (`TRAINER_COACHING_PROGRESS_COMPARISON_API`):
- `GET /api/v1/trainer/trainer_progress_comparison/members`
- `GET /api/v1/trainer/trainer_progress_comparison/snapshots?memberIds=id1,id2`

All active comparison calls invoke `apiFetch<unknown>(...)` (no double-wrapped `ApiResponse<T>`), validate envelopes with Zod, and throw typed `TrainerProgressComparisonApiError` on failure envelopes. Dormant legacy helper functions retained under Zero Feature Eviction are marked `@deprecated` in `ProgressTrackingApi.ts` and excluded from `url_config.ts`.

## 8. Types and Response Shapes
Canonical `ApiResponse<T>` discriminated union validated with Zod (`StatusCodes.BAD_REQUEST` lower bound). MSW failure envelopes include `error`, `errorCode`, `statusCode`, `requestId`, and `data: null`.

## 9. Data Queries and Cache
TanStack Query v5 owns server data; module Zustand store holds only UI selection/metric state. `resolveComparisonQueryScope()` supplies `{ tenantId, branchId, userId }` across reads and invalidations.

## 10. URL and Filter State
Active comparison route uses module-local selection/search/metric/sort state; dormant individual-entry hook retains URL query param syncing (`useTrainerProgressTrackingFilters`).

## 11. UI Composition
`page.tsx` (Server Component) -> `TrainerCoachingProgressComparisonMain` -> `SectionErrorBoundary` isolating `ComparisonView` (`MemberSelector`, `ComparisonChart`, and `ComparisonTable` each wrapped in their own section error boundary) + portaled `QuickViewModal`.

## 12. Forms and Validation
Dormant `ProgressTrackingModal` uses RHF v7 + Zod (`TrainerProgressTrackingCreateProgressEntrySchema`), `buildEmptyEntry()`, `maxLength={1000}` on `notes`, invalid submit scroll+focus (`scrollIntoView({ block: 'center' })`), dirty close guard, and `motion-reduce:hidden` spinner fallback.

## 13. Actions and Mutations
Active comparison route is read-only (member selection, metric switch, sorting, QuickView, CSV export, retry). Dormant mutations retain per-intent UUIDv4 `Idempotency-Key`.

## 14. Loading Empty Error and Not Found
Route files `loading.tsx`, `error.tsx`, and `not-found.tsx` plus section-level `TrainerCoachingProgressComparisonSectionErrorBoundary`, `ComparisonLoadingState`, and `ComparisonEmptyState`.

## 15. Accessibility and Responsive
Desktop semantic `<table>` (`z-10` sticky header) + mobile card stack (`md:hidden`), `min-h-11`/`min-w-11` touch targets across controls and chart metric pills, focus traps + Escape + focus return, `z-30` modals, `z-40` tooltips, `motion-reduce:hidden` spinner fallbacks. Live browser/`axe-core`/7-width checks remain `DEFERRED_TO_HOST_RUNTIME`.

## 16. Localization and Formatting
Locales live in `locales/trainer_coaching_progress_comparison_tracking_{en,hi}.json` (`TRAINER_PROGRESS_TRACKING`, `TRAINER_INFRASTRUCTURE`, `TRAINER_SHELL`). EN/HI parity verified with matching placeholders; `CopyButton` uses localized labels.

## 17. Security Privacy and Logging
- `sanitizeCsvCell()` neutralizes spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`) in CSV export.
- `TrainerInfrastructureUserSafeError` surfaces only verified `TrainerProgressComparisonApiError` messages; raw JS/network/timeout `Error.message` suppressed.
- Zero secrets, zero `localStorage`/`sessionStorage` business persistence, zero PII logs.

## 18. Tests and Regressions
8 Vitest + RTL + MSW test files cover API envelopes, complete history pagination, member filter, scenario registry, route boundary, MSW comparison + retry + CSV flows, and security/safety/CSV/Hindi regressions. Playwright smoke spec lives in mirrored `playwright_E2E/`.

## 19. Dependency Manifest and Boundary
Zero cross-role or sibling business module imports. WET-local copies hold shared trainer primitives. `useTrainerInfrastructureFeedback` uses canonical `@/lib/toast` wrapper (`host-stubs.d.ts` updated with `@/lib/usePermissions` and `@/lib/toast`).

## 20. Standalone Run and Mock Harness
Canonical MSW scenario registry: `mocks/scenarios/trainer_coaching_coaching_progress_comparison.scenarios.ts` (`ACTIVE_RECORDS`, `EMPTY_DATA`, `SERVER_500_ERROR`, `NETWORK_TIMEOUT`, `UNAUTHORIZED_401`, `FORBIDDEN_403`) using `StatusCodes` and canonical `ApiFailure.error`.

## 21. Portability Guide
Copy `coaching_progress_comparison/` with `contracts/`, `config/`, `locales/`, `mocks/`, and `tests/` into a compatible Next.js App Router host. Register `next-intl` namespace and run `npm run i18n:merge`, `tsc --noEmit`, Vitest, ESLint, build, and Playwright.

## 22. Verification and Definition of Done
- Source audit, safe repairs, standalone scratch `tsc --noEmit`, host `tsc --noEmit`, Vitest, ESLint, and `i18n:merge` are verified per the latest audit report.
- Host-runtime checks (`next build`, live backend CRUD/RBAC/CSRF, browser 7-width responsive, `axe-core`, Playwright E2E) remain `DEFERRED_TO_HOST_RUNTIME` / `CONTRACT_MISSING`.

### Gate 10 Reopen Fix Addendum — 2026-12-22
- Aligned `contracts/host-stubs.d.ts` 1:1 with real host `src/lib/api.ts`, `src/lib/session_identity.ts`, `src/config/env.ts`, and `@/components/ui/CopyButton`.
- Fixed `TS2339` (`activeTenantId`/`gymId` missing on host `UserProfile`) in `utils/TrainerCoachingProgressComparisonQueryScope.ts` while preserving deterministic `{ tenantId, branchId, userId }` slots.
- Replaced magic HTTP status codes with `StatusCodes` in `ApiBehavior.test.ts`, `MswBehavior.test.tsx`, `ApiResponseSchema.test.ts`, and `SecurityAndSafety.test.tsx`, adding `error` on failure envelopes.

### Combined FE+BE Audit Repair Addendum — 2026-12-29
- Resolved P0 sibling HTTP conflict: `url_config.ts` now owns strictly `/api/v1/trainer/trainer_progress_comparison/{members,snapshots}` matching BE `TrainerComparisonQueryController` 1:1.
- Switched active comparison hook (`useTrainerCoachingProgressComparisonComparisonScreen`) from N+1 per-member sibling fan-out to a single batched `GET /api/v1/trainer/trainer_progress_comparison/snapshots?memberIds=...` query with Zod `TrainerProgressComparisonSnapshotSchema`.
- Isolated query-key namespace from `'trainer_progress_tracking'` to `'trainer_progress_comparison'` and added `snapshots(memberIds, scope)`.
- Replaced raw `sonner` import in `useTrainerInfrastructureFeedback.ts` with canonical `@/lib/toast` wrapper.
- Added reactive `useComparisonQueryScope()` hook using `@/lib/usePermissions` across Query, ComparisonQueries, Mutations, and ComparisonScreen hooks (plus `host-stubs.d.ts` declarations).
- Added MSW `/api/v1/trainer/trainer_progress_comparison/snapshots` handler (with `400 TRAINER_COMPARISON.FIELD.INVALID_MEMBER_IDS` validation) and updated retained legacy mock handlers (`totalPages: 0` on empty).
