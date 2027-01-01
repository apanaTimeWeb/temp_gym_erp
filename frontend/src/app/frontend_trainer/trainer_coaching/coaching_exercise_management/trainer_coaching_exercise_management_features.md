---
schema_version: '2.11'
role: trainer
domain: trainer_coaching
submodule: coaching_exercise_management
mode: B_AUDIT_REPAIR
baseline: frontend-trainer-v19.zip
status: SOURCE_REPAIRED_RUNTIME_DEFERRED
---

# Trainer Coaching — Exercise Management

## 1. Purpose

Exercise Management provides trainers with browse, search, category filter, sorting, pagination, quick-view inspection, create, edit, and Type-to-Confirm delete workflows for exercises.

## 2. Owners and Scope

Owner: `src/app/frontend_trainer/trainer_coaching/coaching_exercise_management/`.
Mirrored E2E spec: `playwright_E2E/frontend_trainer_e2e/trainer_coaching/coaching_exercise_management/coaching_exercise_management.spec.ts`.

### Gate 11 Five-Gate Classification
- (a) Independent route/URL: Yes (`/frontend_trainer/trainer_coaching/coaching_exercise_management`).
- (b) Independent state/lifecycle: Yes (TanStack Query v5 keys scoped by `{ tenantId, branchId, userId }` + local Zustand modal state).
- (c) Counted executable business files: 27 non-infra files (plus 29 WET-isolated infra primitive copies; route stubs, docs, config, contracts, locales, fixtures/handlers/scenarios, tests excluded).
- (d) Independently testable: Yes (10 Vitest files + isolated MSW scenario harness).
- (e) Backend entity lifecycle & 1:1 API contract: Yes (`GET/POST/PATCH/DELETE /api/v1/trainer/trainer_workout/exercises`; 1:1 BE owner `coaching-exercise-management` verified).
- **Split decision:** Keep cohesive — although raw count is 27 (driven by type-only prop files and view/modal components), all operations manage the single `Exercise` entity CRUD lifecycle on one route. Under the Anti-Action Ban, modal/quick-view actions remain inside `components/`.

## 3. User Stories
- Browse, search (300ms/350ms debounce), filter by category, sort (`name`/`category`/`difficulty`), and paginate exercises on desktop table and mobile card stack.
- Open quick-view modal with validated `http(s)` demonstration video link (`isSafeHttpUrl`).
- Create/edit exercises via RHF v7 + Zod modal with `maxLength`, invalid submit scroll+focus, retry-safe `Idempotency-Key`, and dirty-form navigation guard.
- Delete exercises only after Type-to-Confirm approval using `Idempotency-Key` and scoped cache invalidation.

## 4. Routes and Navigation
Canonical UI route: `/frontend_trainer/trainer_coaching/coaching_exercise_management`. Cross-links to dashboard and workout plans use typed constants in `config/trainer_coaching_exercise_management.url_config.ts`.

## 5. Entities and Aggregate
`TrainerWorkoutExercise`, `TrainerWorkoutCreateExerciseDto`, `TrainerWorkoutCreateExerciseFormValues`, `TrainerWorkoutBrowseQueryParams`, `TrainerExerciseQueryTenantScope`.

## 6. Permissions and Tenant Boundary
Backend RBAC (`@Roles(UserRole.TRAINER)`) and tenant isolation (`TenantContextService` + `gym_id` + `deleted_at IS NULL`) are enforced in `coaching-exercise-management`. Frontend query keys use reactive `useExerciseQueryScope()` (via `@/lib/usePermissions`) returning deterministic `{ tenantId, branchId, userId }` slots (`'no-tenant'`, `'all'`, `'anon'` fallbacks when unauthenticated).

## 7. API Contracts
Owned strictly by `config/trainer_coaching_exercise_management.url_config.ts` (`TRAINER_COACHING_EXERCISE_MANAGEMENT_API`):
- `GET /api/v1/trainer/trainer_workout/exercises`
- `POST /api/v1/trainer/trainer_workout/exercises`
- `PATCH /api/v1/trainer/trainer_workout/exercises/:id`
- `DELETE /api/v1/trainer/trainer_workout/exercises/:id`

All calls use `apiFetch<unknown>(...)` (no double-wrapped `ApiResponse<T>`), validate envelopes with Zod, and throw typed `TrainerWorkoutApiError` on failure envelopes.

## 8. Types and Response Shapes
Canonical `ApiResponse<T>` discriminated union validated with Zod; `statusCode` bounds use `StatusCodes.BAD_REQUEST`. Failure envelopes in MSW mocks/scenarios include canonical `error`, `errorCode`, `statusCode`, `requestId`, and `data: null`.

## 9. Data Queries and Cache
TanStack Query v5 owns server data; module Zustand store (`useTrainerWorkoutStore`) holds only modal open/selection UI state. `useExerciseQueryScope()` provides reactive `{ tenantId, branchId, userId }` slots for queries, mutations, and toolbar refresh invalidations (`resolveExerciseQueryScope()` retained as pure utility/test fallback).

## 10. URL and Filter State
Search, category, page, sortBy, and sortDirection sync with URL search params (`useTrainerWorkoutFilters`).

## 11. UI Composition
`page.tsx` (Server Component + `Suspense`) -> `TrainerCoachingExerciseManagementMain` -> `TrainerCoachingExerciseManagementSectionErrorBoundary` isolating `Banner`, `Toolbar`, and `ExercisesView` (`ExerciseTable` + `QuickViewModal`), plus `ExerciseModal`.

## 12. Forms and Validation
`TrainerWorkoutExerciseModal`: RHF v7 + Zod (`TrainerWorkoutCreateExerciseSchema`), mirrored `maxLength` (`name` 120, `muscle` 64, `category` 64, `videoUrl` 500, `instructions` 1000), invalid submit scroll+focus (`scrollIntoView({ block: 'center' })`), dirty close guard, retry-safe `Idempotency-Key` with automatic rotation on edited failed retry.

## 13. Actions and Mutations
All `POST`/`PATCH`/`DELETE` requests carry UUIDv4 `Idempotency-Key` generated once per intent and reused across retries. Deletes require Type-to-Confirm.

## 14. Loading Empty Error and Not Found
Route files `loading.tsx`, `error.tsx`, and `not-found.tsx` plus section-level `TrainerCoachingExerciseManagementSectionErrorBoundary` and `TrainerWorkoutExerciseEmptyState`.

## 15. Accessibility and Responsive
Desktop semantic `<table>` (`aria-sort`, independent row actions) + mobile card stack (`md:hidden`), 44px touch targets (`min-h-11`, `min-w-11`), focus traps + Escape + focus return, `motion-reduce:hidden` spinner fallbacks, logical CSS properties. Live browser/`axe-core`/7-width checks remain `DEFERRED_TO_HOST_RUNTIME`.

## 16. Localization and Formatting
Locales live in `locales/trainer_coaching_exercise_management_{en,hi}.json` (`TRAINER_WORKOUT`, `TRAINER_INFRASTRUCTURE`, `TRAINER_SHELL`). EN/HI parity verified with matching placeholders; `CopyButton` uses localized `TEXT_COPY_EXERCISE_NAME`.

## 17. Security Privacy and Logging
- `isSafeHttpUrl()` guards `QuickViewModal` media anchor rendering (`javascript:`/`data:` blocked).
- `TrainerInfrastructureUserSafeError` surfaces only verified `TrainerWorkoutApiError` messages; raw JS/network/timeout `Error.message` suppressed.
- Zero secrets, zero `localStorage`/`sessionStorage` business persistence, zero PII logs.

## 18. Tests and Regressions
Vitest + RTL + MSW suites cover API envelopes, schemas, query keys, table semantics, dialog focus trap, mutable mock replay, scenario registry, MSW CRUD + idempotency retry, and security/safety/Hindi regressions. Playwright smoke spec lives in mirrored `playwright_E2E/`.

## 19. Dependency Manifest and Boundary
Zero cross-role or sibling business module imports. WET-local copies hold shared trainer primitives. Approved host primitives: `@/lib/api`, `@/lib/logger`, `@/lib/display_value`, `@/config/env`, `@/lib/socket`, `@/components/ui/CopyButton`.

## 20. Standalone Run and Mock Harness
Canonical MSW scenario registry: `mocks/scenarios/trainer_coaching_coaching_exercise_management.scenarios.ts` (`ACTIVE_RECORDS`, `EMPTY_DATA`, `SERVER_500_ERROR`, `NETWORK_TIMEOUT`, `UNAUTHORIZED_401`, `FORBIDDEN_403`) using `StatusCodes` and canonical `ApiFailure.error`. Mutable mock handlers support pagination `meta`, search/category filter, sorting, and idempotency replay reset.

## 21. Portability Guide
Copy `coaching_exercise_management/` with `contracts/`, `config/`, `locales/`, `mocks/`, and `tests/` into a compatible Next.js App Router host. Register `next-intl` namespace and run `npm run i18n:merge`, `tsc --noEmit`, Vitest, ESLint, build, and Playwright.

## 22. Verification and Definition of Done
- Source audit, safe repairs, standalone scratch `tsc --noEmit`, host `tsc --noEmit`, Vitest, ESLint, and `i18n:merge` are verified per the latest audit report.
- Host-runtime checks (`next build`, live backend CRUD/RBAC/CSRF, browser 7-width responsive, `axe-core`, Playwright E2E) remain `DEFERRED_TO_HOST_RUNTIME` / `CONTRACT_MISSING`.

### Gate 10 Reopen Fix Addendum — 2026-12-22
- Aligned `contracts/host-stubs.d.ts` 1:1 with real host `src/lib/api.ts`, `src/lib/session_identity.ts`, `src/config/env.ts`, and `@/components/ui/CopyButton`.
- Fixed `TS2339` (`activeTenantId`/`gymId` missing on host `UserProfile`) in `utils/TrainerCoachingExerciseManagementQueryScope.ts` while preserving deterministic `{ tenantId, branchId, userId }` slots.
- Replaced `text-info` with `text-info-text` in `TrainerCoachingExerciseManagementToolbar.tsx`.
- Replaced magic HTTP status codes with `StatusCodes` in `Api.test.ts`, `MswBehavior.test.tsx`, `ApiResponseSchema.test.ts`, and `SecurityAndSafety.test.tsx`, adding `error` on failure envelopes.

### Combined FE+BE Audit Repair Addendum — 2026-12-29
- Added canonical `/api/v1` prefix to `TRAINER_COACHING_EXERCISE_MANAGEMENT_API`, MSW handlers, and unit/MSW tests.
- Replaced raw `sonner` import in `useTrainerInfrastructureFeedback.ts` with canonical `@/lib/toast` wrapper (plus `host-stubs.d.ts` declarations for `@/lib/usePermissions` and `@/lib/toast`).
- Added reactive `useExerciseQueryScope()` hook using `@/lib/usePermissions` and wired it in Query and Mutations hooks.
- Aligned Zod schema (`muscle` 64, `category` 64, `muscleGroup` `max(20)` items of `max(64)`), `ExerciseModal` `maxLength={64}`, and EN/HI `ERR_MUSCLE_MAX` locale text with DB `varchar(64)` columns.
- Added `Idempotency-Key` payload-signature rotation on edited failed retry in `ExerciseModal.tsx`.
- Fixed MSW parity: `totalPages: 0` on empty results, `201 Created` on POST, `400 VALIDATION.DTO.FAILED` instead of `422`, preserved explicit `category` on POST/PATCH, `X-Cache: IDEMPOTENCY_HIT` replay header, and `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH` on divergent payload.
- Re-open cross-unit parity fix: migrated `TrainerCoachingExerciseManagementToolbar.tsx` from non-reactive `resolveExerciseQueryScope()` (`getUser()`) to reactive `useExerciseQueryScope()` so manual refresh invalidation always tracks the active tenant/branch/user session.
