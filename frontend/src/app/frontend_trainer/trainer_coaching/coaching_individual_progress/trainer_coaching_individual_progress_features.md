---
schema_version: "2.11"
role: trainer
domain: trainer_coaching
submodule: coaching_individual_progress
mode: B_AUDIT_REPAIR
baseline: frontend-trainer-v19.zip
status: SOURCE_REPAIRED_RUNTIME_DEFERRED
---

# Trainer Coaching — Individual Progress

## 1. Purpose
Individual progress tracking and body-measurement entry management (member selector, summary, ApexCharts trend chart, filterable/sortable/paginated history table + mobile card stack, CSV export, quick-view modal, and add/edit/Type-to-Confirm delete flows).

## 2. Owners and Scope
Owner: `src/app/frontend_trainer/trainer_coaching/coaching_individual_progress/`.
Mirrored E2E spec: `playwright_E2E/frontend_trainer_e2e/trainer_coaching/coaching_individual_progress/coaching_individual_progress.spec.ts`.

### Gate 11 Five-Gate Classification
- (a) Independent route/URL: Yes (`/frontend_trainer/trainer_coaching/coaching_individual_progress`).
- (b) Independent state/lifecycle: Yes (TanStack Query v5 keys scoped by `{ tenantId, branchId, userId }` + local Zustand UI state).
- (c) Counted executable business files: 54 non-infra files (plus 28 WET-isolated infra primitive copies; route stubs, docs, config, contracts, locales, fixtures/handlers/scenarios, tests excluded).
- (d) Independently testable: Yes (22 Vitest files + isolated MSW scenario harness).
- (e) Backend entity lifecycle & 1:1 API contract: Yes (`/api/v1/trainer/trainer_progress_tracking/*`; 1:1 BE owner `coaching-individual-progress` verified).
- **Split decision:** Keep cohesive — the active route (`Main.tsx`) passes `enableComparison: false` and renders only the single-member progress workflow. Retained comparison helper components (`ComparisonChart`, `ComparisonDelta`, `ComparisonTable`, `ComparisonView`, `MemberSelector`, `ComparisonSnapshotBuilder`, `ProgressTrackingMain`) are preserved under Zero Feature Eviction (not deleted), while comparison remains owned by sibling `coaching_progress_comparison`.

## 3. User Stories
- Select a member and review summary metrics, interactive trend chart (weight/BMI/body fat/muscle mass), and paginated/sortable entry history.
- Filter visible entries by search, date range, and BMI category, refresh data, or export formula-safe CSV (`sanitizeCsvCell`).
- Inspect full body measurements in QuickView modal, add/edit entries via RHF v7 + Zod modal with `maxLength` and invalid submit scroll+focus, and delete entries via Type-to-Confirm with retry-safe `Idempotency-Key`.

## 4. Routes and Navigation
Canonical UI route: `/frontend_trainer/trainer_coaching/coaching_individual_progress`.

## 5. Entities and Aggregate
`TrainerProgressTrackingProgressEntry`, `TrainerProgressTrackingProgressSummary`, `TrainerProgressTrackingProgressMemberBasic`, `TrainerProgressTrackingCreateProgressEntryDto`, `TrainerProgressQueryTenantScope`.

## 6. Permissions and Tenant Boundary
Backend RBAC (`@Roles(UserRole.TRAINER)`) and dual-layer tenant isolation (`gym_id`, `branch_id`, `pt_assignments` ownership, `deleted_at IS NULL`) are enforced in `coaching-individual-progress`. Frontend query keys use reactive `useIndividualProgressQueryScope()` (via `@/lib/usePermissions`) returning deterministic `{ tenantId, branchId, userId }` slots (`'no-tenant'`, `'all'`, `'anon'` fallbacks when unauthenticated).

## 7. API Contracts
Owned by `config/trainer_coaching_individual_progress.url_config.ts` (`TRAINER_COACHING_INDIVIDUAL_PROGRESS_API`):
- `GET /api/v1/trainer/trainer_progress_tracking/members`
- `GET /api/v1/trainer/trainer_progress_tracking/:memberId/entries`
- `POST /api/v1/trainer/trainer_progress_tracking/:memberId/entries`
- `PATCH /api/v1/trainer/trainer_progress_tracking/:memberId/entries/:entryId`
- `DELETE /api/v1/trainer/trainer_progress_tracking/:memberId/entries/:entryId`
- `GET /api/v1/trainer/trainer_progress_tracking/:memberId/summary`

All calls invoke `apiFetch<unknown>(...)` (no double-wrapped `ApiResponse<T>`), validate envelopes with Zod, and throw typed `TrainerProgressTrackingApiError` on failure envelopes.

## 8. Types and Response Shapes
Canonical `ApiResponse<T>` discriminated union validated with Zod; `statusCode` bounds use `StatusCodes.BAD_REQUEST`. MSW failure envelopes include `error`, `errorCode`, `statusCode`, `requestId`, and `data: null`.

## 9. Data Queries and Cache
TanStack Query v5 owns server data; module Zustand store holds only UI modal/selection state. `resolveIndividualProgressQueryScope()` supplies `{ tenantId, branchId, userId }` across reads and invalidations.

## 10. URL and Filter State
`memberId`, `view`, `page`, `sortBy`, and `sortDirection` sync with URL search params (`useTrainerProgressTrackingFilters`).

## 11. UI Composition
`page.tsx` (Server Component + `Suspense`) -> `TrainerCoachingIndividualProgressMain` -> `TrainerCoachingIndividualProgressSectionErrorBoundary` isolating `IndividualView` (`Chart` and `Table` each wrapped in their own section error boundary), `FilterBar`, `QuickViewModal`, and `TrainerProgressTrackingModal`.

## 12. Forms and Validation
`TrainerProgressTrackingModal`: RHF v7 + Zod (`TrainerProgressTrackingCreateProgressEntrySchema`), fresh date default per create open (`buildEmptyEntry()`), `maxLength={1000}` on `notes`, invalid submit scroll+focus (`scrollIntoView({ block: 'center' })`), dirty close guard, `motion-reduce:hidden` spinner fallback.

## 13. Actions and Mutations
All `POST`/`PATCH`/`DELETE` requests carry UUIDv4 `Idempotency-Key` generated once per intent and reused across retries. Deletes require Type-to-Confirm.

## 14. Loading Empty Error and Not Found
Route files `loading.tsx`, `error.tsx`, and `not-found.tsx` plus section-level `TrainerCoachingIndividualProgressSectionErrorBoundary` and `TrainerProgressTrackingEmptyState`.

## 15. Accessibility and Responsive
Desktop semantic `<table>` (`z-10` sticky header) + mobile card stack (`md:hidden`), 44px touch targets (`min-h-11`, `min-w-11`), focus traps + Escape + focus return, `motion-reduce:hidden` spinner fallbacks, logical CSS properties. Live browser/`axe-core`/7-width checks remain `DEFERRED_TO_HOST_RUNTIME`.

## 16. Localization and Formatting
Locales live in `locales/trainer_coaching_individual_progress_tracking_{en,hi}.json` (`TRAINER_PROGRESS_TRACKING`, `TRAINER_INFRASTRUCTURE`, `TRAINER_SHELL`). EN/HI parity verified with matching placeholders; `CopyButton` uses localized labels.

## 17. Security Privacy and Logging
- `sanitizeCsvCell()` neutralizes spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`) in CSV export.
- `TrainerInfrastructureUserSafeError` surfaces only verified `TrainerProgressTrackingApiError` messages; raw JS/network/timeout `Error.message` suppressed.
- Zero secrets, zero `localStorage`/`sessionStorage` business persistence, zero PII logs.

## 18. Tests and Regressions
22 Vitest + RTL + MSW test files cover API envelopes, complete history pagination, schemas, query keys, filters, mutations, store, main behavior, comparison delta/snapshot, route states, scenario registry, MSW CRUD + idempotency retry, and security/safety/CSV/Hindi regressions. Playwright smoke spec lives in mirrored `playwright_E2E/`.

## 19. Dependency Manifest and Boundary
Zero cross-role or sibling business module imports. WET-local copies hold shared trainer primitives. Host `src/lib/trainerMockHandlers.ts` imports fixtures from `mocks/fixtures/TrainerCoachingIndividualProgressProgressTrackingMockData.ts` (exports preserved).

## 20. Standalone Run and Mock Harness
Canonical MSW scenario registry: `mocks/scenarios/trainer_coaching_coaching_individual_progress.scenarios.ts` (`ACTIVE_RECORDS`, `EMPTY_DATA`, `SERVER_500_ERROR`, `NETWORK_TIMEOUT`, `UNAUTHORIZED_401`, `FORBIDDEN_403`) using `StatusCodes` and canonical `ApiFailure.error`.

## 21. Portability Guide
Copy `coaching_individual_progress/` with `contracts/`, `config/`, `locales/`, `mocks/`, and `tests/` into a compatible Next.js App Router host. Register `next-intl` namespace and run `npm run i18n:merge`, `tsc --noEmit`, Vitest, ESLint, build, and Playwright.

## 22. Verification and Definition of Done
- Source audit, safe repairs, standalone scratch `tsc --noEmit`, host `tsc --noEmit`, Vitest, ESLint, and `i18n:merge` are verified per the latest audit report.
- Host-runtime checks (`next build`, live backend CRUD/RBAC/CSRF, browser 7-width responsive, `axe-core`, Playwright E2E) remain `DEFERRED_TO_HOST_RUNTIME` / `CONTRACT_MISSING`.

### Gate 10 Reopen Fix Addendum — 2026-12-22
- Aligned `contracts/host-stubs.d.ts` 1:1 with real host `src/lib/api.ts`, `src/lib/session_identity.ts`, `src/config/env.ts`, and `@/components/ui/CopyButton`.
- Fixed `TS2339` (`activeTenantId`/`gymId` missing on host `UserProfile`) in `utils/TrainerCoachingIndividualProgressQueryScope.ts` while preserving deterministic `{ tenantId, branchId, userId }` slots.
- Removed `dark:[color-scheme:dark]` overrides from `FilterBar.tsx` and `Modal.tsx`.
- Replaced magic HTTP status codes with `StatusCodes` in `MswBehavior.test.tsx`, `ApiBehavior.test.ts`, `ApiResponseSchema.test.ts`, and `SecurityAndSafety.test.tsx`, adding `error` on failure envelopes.

### Combined FE+BE Audit Repair Addendum — 2026-12-29
- Added canonical `/api/v1` prefix to `TRAINER_COACHING_INDIVIDUAL_PROGRESS_API`, MSW browse/mutation handlers, and MSW tests.
- Replaced raw `sonner` import in `useTrainerInfrastructureFeedback.ts` with canonical `@/lib/toast` wrapper (plus `host-stubs.d.ts` declarations for `@/lib/usePermissions` and `@/lib/toast`).
- Added reactive `useIndividualProgressQueryScope()` hook using `@/lib/usePermissions` and wired it across Query, Mutations, and ComparisonQueries hooks (fixing missing scope in `ComparisonQueries`).
- Aligned Zod schema & modal HTML bounds for `chestCm`/`waistCm`/`hipCm` (`10..300`) with BE DTO.
- Added `Idempotency-Key` payload-signature rotation on edited failed retry in `useTrainerProgressTrackingMain`.
- Fixed MSW parity: `totalPages: 0` on empty results, `201 Created` on POST, `400 VALIDATION.DTO.FAILED` instead of `422`, `X-Cache: IDEMPOTENCY_HIT` replay header, and `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH` on divergent payload.
