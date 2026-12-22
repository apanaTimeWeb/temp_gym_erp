---
schema_version: "2.11"
role: trainer
domain: trainer_coaching
submodule: coaching_workout_plans
mode: B_AUDIT_REPAIR
baseline: frontend-trainer-v19.zip
status: SOURCE_REPAIRED_RUNTIME_DEFERRED
---

# Trainer Coaching — Workout Plans

## 1. Purpose
Workout plan library and assignment workspace: searchable/filterable/sortable/paginated workout plan cards, banner summary, QuickView modal with clipboard summary copy and Clone preview, batch Assign modal, and Create/Edit/Clone plan modal with day-wise exercise builder.

## 2. Owners and Scope
Owner: `src/app/frontend_trainer/trainer_coaching/coaching_workout_plans/`.
Domain entry redirect: `src/app/frontend_trainer/trainer_coaching/page.tsx` redirects to `TRAINER_COACHING_WORKOUT_PLANS_ROUTES.LIST`.
Mirrored E2E spec: `playwright_E2E/frontend_trainer_e2e/trainer_coaching/coaching_workout_plans/coaching_workout_plans.spec.ts`.

### Gate 11 Five-Gate Classification
- (a) Independent route/URL: Yes (`/frontend_trainer/trainer_coaching/coaching_workout_plans`).
- (b) Independent state/lifecycle: Yes (TanStack Query v5 keys scoped by `{ tenantId, branchId, userId }` + local Zustand modal/selection store).
- (c) Counted executable business files: 48 non-infra files (plus 27 WET-isolated infra primitive copies; route stubs, docs, config, contracts, locales, fixtures/handlers/scenarios, tests excluded).
- (d) Independently testable: Yes (19 Vitest files + isolated MSW scenario harness).
- (e) Backend entity lifecycle & 1:1 API contract: Yes (`/trainer/trainer_workout/*`; backend controller verification `CONTRACT_MISSING`).
- **Split decision:** Keep cohesive — plan browse, QuickView, Clone, batch Assign, and Create/Edit/Delete all share the workout plan aggregate lifecycle. Exercise catalog management lives in sibling `coaching_exercise_management`.

## 3. User Stories
- Browse, search (350ms debounced), filter by category, sort (name/category/level + direction), refresh, and paginate workout plans.
- Inspect plan breakdown in QuickView, copy formatted summary, or clone into a prefilled plan modal.
- Batch-assign a workout plan to members loaded from `ASSIGNED_MEMBERS` with retry-safe `Idempotency-Key`.
- Create, edit, and Type-to-Confirm delete workout plans with day-wise exercise rows.

## 4. Routes and Navigation
Canonical UI route: `/frontend_trainer/trainer_coaching/coaching_workout_plans`.

## 5. Entities and Aggregate
`TrainerWorkoutWorkout`, `TrainerWorkoutWorkoutExercise`, `TrainerWorkoutExercise`, `TrainerWorkoutAssignedMember`, `TrainerWorkoutAssignResult`, `TrainerWorkoutQueryTenantScope`.

## 6. Permissions and Tenant Boundary
Backend RBAC/tenant enforcement is `CONTRACT_MISSING` (frontend-only repo). Frontend query keys include deterministic `{ tenantId, branchId, userId }` slots (`'no-tenant'`, `'all'`, `'anon'` fallbacks when synchronous `getUser()` returns `null`).

## 7. API Contracts
Owned by `config/trainer_coaching_workout_plans.url_config.ts` (`TRAINER_COACHING_WORKOUT_PLANS_API`):
- `GET /trainer/trainer_workout/workouts`
- `POST /trainer/trainer_workout/workouts`
- `PATCH /trainer/trainer_workout/workouts/:id`
- `DELETE /trainer/trainer_workout/workouts/:id`
- `POST /trainer/trainer_workout/workouts/:id/assign`
- `GET /trainer/trainer_workout/assigned-members`
- `GET /trainer/trainer_workout/exercises` / `POST` / `PATCH` / `DELETE` (retained helper endpoints)

All calls invoke `apiFetch<unknown>(...)` (zero double-wrapped `ApiResponse<T>`), validate envelopes with Zod, and throw typed `TrainerWorkoutApiError` on failure envelopes.

## 8. Types and Response Shapes
Canonical `ApiResponse<T>` discriminated union validated with Zod (`StatusCodes.BAD_REQUEST` lower bound). MSW failure envelopes include `error`, `errorCode`, `statusCode`, `requestId`, and `data: null`.

## 9. Data Queries and Cache
TanStack Query v5 owns server state; module Zustand store holds only UI modal/clone/edit IDs. `resolveWorkoutPlansQueryScope()` supplies deterministic `{ tenantId, branchId, userId }` across reads and invalidations.

## 10. URL and Filter State
Search, category, page, sortBy, and sortDirection sync with URL search params (`useTrainerWorkoutFilters`).

## 11. UI Composition
`page.tsx` (Server Component) -> `TrainerCoachingWorkoutPlansMain` -> `SectionErrorBoundary` isolating `Banner` and `PlansView`, plus `Toolbar`, `Modal`, `QuickViewModal`, and `AssignModal`.

## 12. Forms and Validation
- `ModalForm`: RHF v7 + Zod (`name` max 120, `focus` max 120, `duration` max 60, `goal` max 200, `assignedMemberId` max 120, `tags` max 200, `instructions` max 1000), `noUncheckedIndexedAccess`-safe date validation, invalid submit `scrollIntoView` + `focus()`, dirty close guard, `motion-reduce:hidden` spinner.
- `Toolbar` & `AssignModal` search inputs: `maxLength={120}`, `border-border-input`.

## 13. Actions and Mutations
All `POST`/`PATCH`/`DELETE` requests carry UUIDv4 `Idempotency-Key` generated once per intent and reused across retries. Deletes use Type-to-Confirm.

## 14. Loading Empty Error and Not Found
Route files `loading.tsx`, `error.tsx`, and `not-found.tsx` plus section-level `TrainerCoachingWorkoutPlansSectionErrorBoundary` and `TrainerWorkoutEmptyState`.

## 15. Accessibility and Responsive
44px touch targets (`min-h-11`, `min-w-11` incl. `SelectedChips` remove & `Toolbar` clear), `z-30` modals (`Modal`, `QuickViewModal`, `AssignModal`, `ConfirmModal`), `z-40` dropdowns/tooltips (`SearchableDropdown`, `Tooltip`), logical CSS (`start`/`end`/`ps`/`pe`/`ms`), `motion-reduce:hidden` spinner fallbacks. Live browser/`axe-core`/7-width checks remain `DEFERRED_TO_HOST_RUNTIME`.

## 16. Localization and Formatting
Locales live in `locales/trainer_coaching_workout_plans_{en,hi}.json` (`TRAINER_WORKOUT`, `TRAINER_INFRASTRUCTURE`, `TRAINER_SHELL`). EN/HI parity verified with matching placeholders (`TEXT_WP_*` scoped keys).

## 17. Security Privacy and Logging
- `TrainerInfrastructureUserSafeError` surfaces only verified `TrainerWorkoutApiError` messages; raw JS/network/timeout `Error.message` suppressed.
- Zero secrets, zero `localStorage`/`sessionStorage` business persistence, zero PII logs.
- Optional media URLs validated to `http:`/`https:`.

## 18. Tests and Regressions
19 Vitest + RTL + MSW test files cover API envelopes, schemas, filters, URL utils, store, mutations, mock handlers, QuickView/Clone/Assign flows, Create + Delete retry idempotency, route states, and security/safety/Hindi regressions. Playwright smoke spec lives in mirrored `playwright_E2E/`.

## 19. Dependency Manifest and Boundary
Zero cross-role or sibling business module imports. WET-local copies hold shared trainer primitives. Host `src/lib/trainerMockHandlers.ts` imports fixture exports from `mocks/handlers/TrainerCoachingWorkoutPlansMockData.ts` (preserved untouched). Host `src/lib/toast.ts` wrapper is absent (`useTrainerInfrastructureFeedback` uses `sonner` with `{ id }`).

## 20. Standalone Run and Mock Harness
Canonical MSW scenario registry: `mocks/scenarios/trainer_coaching_coaching_workout_plans.scenarios.ts` (`ACTIVE_RECORDS`, `EMPTY_DATA`, `SERVER_500_ERROR`, `NETWORK_TIMEOUT`, `UNAUTHORIZED_401`, `FORBIDDEN_403`) using `StatusCodes` and canonical `ApiFailure.error`.

## 21. Portability Guide
Copy `coaching_workout_plans/` with `contracts/`, `config/`, `locales/`, `mocks/`, and `tests/` into a compatible Next.js App Router host. Register `next-intl` namespace and run `npm run i18n:merge`, `tsc --noEmit`, Vitest, ESLint, build, and Playwright.

## 22. Verification and Definition of Done
- Source audit, safe repairs, standalone scratch `tsc --noEmit`, host `tsc --noEmit`, Vitest, ESLint, and `i18n:merge` are verified per the latest audit report.
- Host-runtime checks (`next build`, live backend CRUD/RBAC/CSRF, browser 7-width responsive, `axe-core`, Playwright E2E) remain `DEFERRED_TO_HOST_RUNTIME` / `CONTRACT_MISSING`.

### Gate 10 Reopen Fix Addendum — 2026-12-22
- Aligned `contracts/host-stubs.d.ts` 1:1 with real host `src/lib/api.ts`, `src/lib/session_identity.ts`, and `src/config/env.ts`.
- Fixed `TS2339` (`activeTenantId`/`gymId` missing on host `UserProfile`) in `utils/TrainerCoachingWorkoutPlansQueryScope.ts` while preserving deterministic `{ tenantId, branchId, userId }` slots.
- Normalized bare `text-secondary`, `hover:text-primary`, `text-primary`, `border-focus`, `border-border` (on inputs), and `text-danger`/`text-success`/`text-warning` across `ExerciseFields.tsx`, `Constants.ts`, and `error.tsx`.
- Removed `dark:[color-scheme:dark]` overrides from `ModalForm.tsx`.
- Replaced magic HTTP status codes with `StatusCodes` in `ApiBehavior.test.ts`, `MswBehavior.test.tsx`, `ApiResponseSchema.test.ts`, and `SecurityAndSafety.test.tsx`, adding `error` on failure envelopes.
- Noted static `TRAINER_WORKOUT_EXERCISE_LIBRARY` `<datalist>` suggestion array in `ExerciseFields.tsx` — preserved under Zero Feature Eviction pending live exercise-catalog contract wiring.
