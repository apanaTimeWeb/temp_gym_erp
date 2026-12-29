---
schema_version: "2.11"
role: trainer
domain: trainer_coaching
submodule: coaching_diet_library_and_assignments
mode: B_AUDIT_REPAIR
baseline: frontend-trainer-v19.zip
status: SOURCE_REPAIRED_RUNTIME_DEFERRED
---

# Trainer Coaching — Diet Library and Assignments

## 1. Purpose

Diet Library and Assignments allows authenticated trainers to browse, search, filter, sort, paginate, inspect, create, edit, duplicate, request manager-approved deletion, copy summary text, and batch-assign diet plans to assigned members.

## 2. Owners and Scope

Owner: `src/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/`.
Mirrored E2E spec: `playwright_E2E/frontend_trainer_e2e/trainer_coaching/coaching_diet_library_and_assignments/coaching_diet_library_and_assignments.spec.ts`.

### Gate 11 Five-Gate Classification
- (a) Independent route/URL: Yes (`/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments`).
- (b) Independent state/lifecycle: Yes (TanStack Query v5 keys scoped by `{ tenantId, branchId, userId }` + local modal/filter UI state).
- (c) Counted executable business files: 37 non-infra files (plus 29 WET-isolated infra primitive copies; route stubs, docs, config, contracts, locales, fixtures/handlers/scenarios, tests excluded).
- (d) Independently testable: Yes (16 Vitest files + isolated MSW scenario harness).
- (e) Backend entity lifecycle & 1:1 API contract: Yes (diet plans + trainer-visible assigned members under `/api/v1/trainer/trainer_library/*`; 1:1 BE owner `coaching-diet-library-and-assignments` verified).
- **Split decision:** Keep cohesive — although raw business file count exceeds 25 (driven by type-only prop files and dialogs), all actions (`create`, `edit`, `duplicate`, `request-deletion`, `assign`, `copy`) operate on the single `DietPlan` entity lifecycle inside one route. Under the Anti-Action Ban, modal actions must stay in `components/` rather than becoming nano/action sub-modules.

## 3. User Stories
- Browse, search (300ms debounce), filter by goal, sort (`name`/`calories`/`protein`, asc/desc), and paginate diet plans.
- Inspect plan details in a modal, copy a localized plain-text summary, duplicate a plan, edit a plan, or submit a manager-approved deletion request.
- Create a new custom diet plan with clean empty create defaults (Rule 3B.1), macro validation, dynamic meal breakdown, dirty-form navigation guard, and retry-safe `Idempotency-Key`.
- Assign a selected plan to one or multiple members using a searchable checklist, chips tray, select-all/deselect-all, and per-member retry-safe `Idempotency-Key`.

## 4. Routes and Navigation
Canonical UI route: `/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments` (`TRAINER_COACHING_DIET_LIBRARY_AND_ASSIGNMENTS_ROUTES.LIST`). Dashboard recovery link targets `TRAINER_COACHING_DIET_LIBRARY_AND_ASSIGNMENTS_ROUTES.DASHBOARD`.

## 5. Entities and Aggregate
Entities and DTO schemas live in `types/` and `schemas/`: `TrainerLibraryDietPlan`, `TrainerLibraryAssignedMember`, `TrainerLibraryDietPlanFormValues`, `TrainerDietAssignmentValues`, `TrainerLibraryQueryParams`, and `TrainerLibraryQueryTenantScope`.

## 6. Permissions and Tenant Boundary
Backend RBAC (`@Roles(UserRole.TRAINER)`) and dual-layer tenant isolation (`TenantDataSourceManagerService` + `gym_id` / optional `branch_id` / `deleted_at IS NULL` + `pt_assignments` ownership) are enforced in `coaching-diet-library-and-assignments`. Frontend query keys use reactive `useDietLibraryQueryScope()` (via `@/lib/usePermissions`) returning deterministic `{ tenantId, branchId, userId }` slots (`'no-tenant'`, `'all'`, `'anon'` fallbacks when unauthenticated).

## 7. API Contracts
Owned strictly by `config/trainer_coaching_diet_library_and_assignments.url_config.ts` (`TRAINER_COACHING_DIET_LIBRARY_AND_ASSIGNMENTS_API`):
- `GET /api/v1/trainer/trainer_library/diet-plans`
- `POST /api/v1/trainer/trainer_library/diet-plans`
- `PATCH /api/v1/trainer/trainer_library/diet-plans/:id`
- `POST /api/v1/trainer/trainer_library/diet-plans/:id/request-deletion`
- `GET /api/v1/trainer/trainer_library/assigned-members`
- `PATCH /api/v1/trainer/trainer_library/assigned-members/:memberId/diet`

All API calls in `api/TrainerCoachingDietLibraryAndAssignmentsApi.ts` invoke `apiFetch<unknown>(...)` (no double-wrapped `ApiResponse<T>`), validate envelopes via `TrainerInfrastructureApiResponseSchema`, and throw typed `TrainerLibraryApiError` on failure envelopes.

## 8. Types and Response Shapes
Canonical `ApiResponse<T>` discriminated union validated with Zod at the API boundary (`schemas/TrainerCoachingDietLibraryAndAssignmentsApiSchema.ts` and `schemas/TrainerCoachingDietLibraryAndAssignmentsTrainerInfrastructureApiResponseSchema.ts`). Failure envelopes include `error`, `errorCode`, `statusCode`, `requestId`, and `data: null`; `statusCode` bounds use `StatusCodes.BAD_REQUEST`.

## 9. Data Queries and Cache
TanStack Query v5 owns server data. `resolveDietLibraryQueryScope()` resolves `{ tenantId, branchId, userId }` deterministically for both queries and mutation invalidations. No optimistic updates are used for mutations.

## 10. URL and Filter State
`search`, `goal`, `sortBy`, `sortDirection`, and `page` are synced with URL search params (`useSearchParams`/`router.replace`). Malformed `page` values normalize to `1` via `TrainerLibraryParsePage`.

## 11. UI Composition
`page.tsx` (Server Component + `Suspense`) -> `TrainerLibraryMain` -> `TrainerCoachingDietLibraryAndAssignmentsSectionErrorBoundary` isolating `TrainerLibraryTabs` and `TrainerLibraryDietGrid`, plus `DietModal`, `DietFormModal`, `DietFormMealsSection`, `DeleteRequestModal`, `AssignModal`, `SelectedChips`, `EmptyState`, `LoadingSkeleton`, and `NotFoundView`.

## 12. Forms and Validation
- `DietFormModal` + `DietFormMealsSection`: RHF v7 + Zod (`TrainerLibraryDietPlanFormSchema`), clean empty defaults (Rule 3B.1), mirrored `maxLength`, i18n error keys resolved via `t(...)`, invalid submit scroll+focus (`scrollIntoView({ block: 'center' })`), dirty close guard, retry-safe `Idempotency-Key`. Core meal locking applies only when the initial loaded meal name is `breakfast`/`lunch`/`dinner`.
- `AssignModal`: RHF v7 + Zod (`trainerDietAssignmentSchema`), clickable submit when empty (Rule 15B) showing localized `ERR_SELECT_AT_LEAST_ONE_MEMBER`, searchable checklist, chips tray, select-all, dirty close guard.
- `DeleteRequestModal`: Reason textarea (`maxLength={500}`), manager-approval warning, dirty close guard, retry-safe `Idempotency-Key`.

## 13. Actions and Mutations
All mutating requests (`POST`/`PATCH`) send RFC-4122 UUIDv4 `Idempotency-Key` generated once per intent and retained across identical retries. `DietFormModal` and `DeleteRequestModal` rotate the key automatically when the payload is edited after a failed attempt (preventing `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`). Batch assignment in `TrainerLibraryMain` issues an independent UUIDv4 per `(batchIntent, memberId)` via an in-memory `Map` ref (never `${idempotencyKey}-${idx}`).

## 14. Loading Empty Error and Not Found
Route files `loading.tsx`, `error.tsx`, and `not-found.tsx` exist alongside section-level `TrainerCoachingDietLibraryAndAssignmentsSectionErrorBoundary` (logging via `@/lib/logger` with no PII/raw messages) and `TrainerLibraryEmptyState`.

## 15. Accessibility and Responsive
Semantic heading hierarchy (`h1` -> `h2` -> `h3`), 44px touch targets (`min-h-11`, `min-w-11`), focus traps + Escape + focus return in modals, `motion-safe:` animations with `motion-reduce:hidden` spinner fallbacks, and logical CSS properties (`ps-*`, `pe-*`, `start-*`, `end-*`). Live browser/axe-core/7-width visual checks are `DEFERRED_TO_HOST_RUNTIME`.

## 16. Localization and Formatting
Locales live in `locales/coaching_diet_library_and_assignments_{en,hi}.json` containing `TRAINER_LIBRARY`, `TRAINER_INFRASTRUCTURE`, and `TRAINER_SHELL` namespaces. EN/HI parity verified with matching placeholder tokens. Validation errors, summary clipboard headers, section error copy, and fallback error messages are localized. Numbers format via `TrainerLibraryFormatNumber` (`Intl.NumberFormat`).

## 17. Security Privacy and Logging
`TrainerInfrastructureUserSafeError` surfaces only verified `TrainerLibraryApiError` messages; raw JS/network/timeout `Error.message` strings are suppressed in favor of localized fallback copy. `useTrainerLibraryLogic` never stores raw `err.message` into `saveErrorMessage`. No secrets, no `dangerouslySetInnerHTML`, no `window.alert`/`confirm`, no business data in `localStorage`/`sessionStorage`.

## 18. Tests and Regressions
Unit, hook, API, route-state, MSW behavior, mock reset, scenario registry, and security/safety/Hindi regression tests run with Vitest + RTL + MSW under this module folder. Playwright route smoke spec lives in the mirrored `playwright_E2E/` directory.

## 19. Dependency Manifest and Boundary
Zero cross-role or sibling business module imports. Module-local WET copies hold formerly shared `trainer_infrastructure` UI/hooks/schemas/utils. Host imports are limited to approved infra contracts (`@/lib/api`, `@/lib/logger`, `@/lib/display_value`, `@/config/env`, `@/lib/socket`). Host `src/lib/trainerMockHandlers.ts` consumes `mocks/fixtures/TrainerCoachingDietLibraryAndAssignmentsMockData.ts` (exports preserved).

## 20. Standalone Run and Mock Harness
Canonical MSW scenario registry: `mocks/scenarios/trainer_coaching_coaching_diet_library_and_assignments.scenarios.ts` (`ACTIVE_RECORDS`, `EMPTY_DATA`, `SERVER_500_ERROR`, `NETWORK_TIMEOUT`, `UNAUTHORIZED_401`, `FORBIDDEN_403`) using `StatusCodes` and canonical `ApiFailure.error`. Mutable mock handlers in `mocks/handlers/TrainerCoachingDietLibraryAndAssignmentsMockHandlers.ts` support pagination `meta`, search/filter/sort, and idempotency replay reset via `resetTrainerLibraryMockState()`. Standalone `tests/harness/{bootstrap.ts,Harness.tsx,ScenarioSelector.tsx}` compiled cleanly under scratch `tsc --noEmit`.

## 21. Portability Guide
Copy `coaching_diet_library_and_assignments/` (with `contracts/`, `config/`, `locales/`, `mocks/`, `tests/`) into a compatible Next.js App Router host providing `@/lib/api`, `@/lib/logger`, `@/lib/display_value`, `@/config/env`, `@/lib/socket`, semantic Tailwind tokens, and `next-intl` namespace registration. Run `npm run i18n:merge`, `tsc --noEmit`, Vitest, ESLint, build, and Playwright.

## 22. Verification and Definition of Done
- Source audit, safe repairs, standalone scratch `tsc --noEmit`, host `tsc --noEmit`, Vitest, ESLint, and `i18n:merge` are verified per the latest audit report.
- Host-runtime checks (`next build`, live backend CRUD/RBAC/CSRF, browser 7-width responsive, `axe-core`, Playwright E2E) remain `DEFERRED_TO_HOST_RUNTIME` / `CONTRACT_MISSING`.

### Gate 10 Reopen Fix Addendum — 2026-12-22
- Aligned `contracts/host-stubs.d.ts` 1:1 with real host `src/lib/api.ts`, `src/lib/session_identity.ts`, and `src/config/env.ts` (replaced legacy `SessionUser` with `UserProfile` and added `declare module '@/lib/session_identity'`).
- Fixed `TS2339` (`activeTenantId`/`gymId` missing on host `UserProfile`) in `utils/TrainerCoachingDietLibraryAndAssignmentsQueryScope.ts` using deterministic `{ tenantId, branchId, userId }` normalization against the real host `UserProfile` contract.
- Replaced `text-info` with `text-info-text` in `TrainerCoachingDietLibraryAndAssignmentsTabs.tsx`.
- Replaced magic HTTP status codes with `StatusCodes` in `ApiBehavior.test.ts`, `MswBehavior.test.tsx`, `ApiResponseSchema.test.ts`, and `SecurityAndSafety.test.tsx`, adding `error` on failure envelopes.

### Combined FE+BE Audit Repair Addendum — 2026-12-29
- Added canonical `/api/v1` prefix to all `TRAINER_COACHING_DIET_LIBRARY_AND_ASSIGNMENTS_API` URLs and MSW handlers matching BE controller prefix.
- Replaced non-UUIDv4 `${idempotencyKey}-${idx}` batch assignment keys in `Main.tsx` with per-member RFC-4122 UUIDv4 generation via `useRef<Map<string, string>>()`.
- Added reactive `useDietLibraryQueryScope()` hook using `@/lib/usePermissions` (with `host-stubs.d.ts` declarations for `@/lib/usePermissions` and `@/lib/toast`) and wired it in Logic, Assignment, and Mutations hooks.
- Aligned Zod schema, `maxLength`, `step={1}`, inline meal error rendering, and EN/HI Devanagari locale keys with BE DTO/DB bounds (`description` 300, `goal` 2..60, integer macros, `meals` max 30, meal `name` 100, meal `items`/`description` 200, `ERR_DELETION_REASON_MIN`).
- Added `Idempotency-Key` payload-signature rotation on edited failed retries in `DietFormModal` and `DeleteRequestModal`.
- Fixed MSW parity: `totalPages: 0` on empty results, `201 Created` on POST, `404` / `400 VALIDATION.DTO.FAILED` instead of `422` on assignment, `X-Cache: IDEMPOTENCY_HIT` replay header, and `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH` on divergent payload.
- Preserved `TRAINER_LIBRARY_MOCK_LIBRARY_DIET_PLANS` and `TRAINER_LIBRARY_MOCK_LIBRARY_ASSIGNED_MEMBERS` exports consumed by host `src/lib/trainerMockHandlers.ts`.
