---
schema_version: "2.11"
role: trainer
domain: trainer_coaching
submodule: coaching_sessions
mode: B_AUDIT_REPAIR
baseline: frontend-trainer-v19.zip
status: SOURCE_REPAIRED_RUNTIME_DEFERRED
---

# Trainer Coaching — Coaching Sessions

## 1. Purpose
Trainer coaching session workspace: KPI summary cards, client booking requests (accept/decline), searchable/filterable/sortable/paginated session list, formula-safe CSV export, schedule modal, edit modal, attendance modal, and live workout floor tracker modal.

## 2. Owners and Scope
Owner: `src/app/frontend_trainer/trainer_coaching/coaching_sessions/`.
Mirrored E2E spec: `playwright_E2E/frontend_trainer_e2e/trainer_coaching/coaching_sessions/coaching_sessions.spec.ts`.

### Gate 11 Five-Gate Classification
- (a) Independent route/URL: Yes (`/frontend_trainer/trainer_coaching/coaching_sessions`).
- (b) Independent state/lifecycle: Yes (TanStack Query v5 keys scoped by `{ tenantId, branchId, userId }`).
- (c) Counted executable business files: 62 non-infra files (plus 25 WET-isolated infra primitive copies; route stubs, docs, config, contracts, locales, fixtures/handlers/scenarios, tests excluded).
- (d) Independently testable: Yes (22 Vitest files + isolated MSW scenario harness).
- (e) Backend entity lifecycle & 1:1 API contract: Verified 1:1 against `backend/src/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/` (`@Controller('trainer')`). All 10 routes match exact method+path with canonical `/api/v1` prefix (mixed `/api/v1/trainer/sessions` and `/api/v1/trainer/trainer_sessions/*` preserved intentionally).
- **Split decision:** Keep cohesive — sessions list, KPIs, booking requests, attendance, edit/schedule, and live workout all mutate/read the same session lifecycle. Splitting into sibling sub-modules is deferred until backend contracts confirm separate lifecycles.

## 3. User Stories
- Review KPI cards (today, completed this week, no-shows this month, attendance rate) and retry failed KPI windows independently.
- Accept or decline client PT booking requests with retry-safe `Idempotency-Key`.
- Search, filter (status/client/type/date), sort, paginate, refresh, and export formula-safe CSV (`sanitizeCsvCell`) for sessions.
- Schedule, edit, mark attendance, mark no-show, cancel (Type-to-Confirm), and run the live workout floor tracker stopwatch/set logger.

## 4. Routes and Navigation
Canonical UI route: `/frontend_trainer/trainer_coaching/coaching_sessions`.

## 5. Entities and Aggregate
`TrainerSessionsTrainerSession`, `TrainerSessionsTrainerSessionMember`, `TrainerSessionsCreateSessionDto`, `TrainerSessionsBookingRequestItem`, `LiveWorkoutExercise`, `LiveWorkoutSet`, `TrainerSessionsQueryTenantScope`.

## 6. Permissions and Tenant Boundary
Backend RBAC/tenant enforcement uses global JWT guard + `@Roles(UserRole.TRAINER)` with `gym_id`, `branch_id`, and `trainer_staff_id` predicates. Frontend query keys use reactive `useSessionsQueryScope()` backed by `usePermissions()` (with deterministic `'no-tenant'`, `'all'`, `'anon'` fallbacks and `resolveSessionsQueryScope()` retained for pure utility/test helpers).

## 7. API Contracts
Owned by `config/trainer_coaching_sessions.url_config.ts` (`TRAINER_COACHING_SESSIONS_API`):
- `GET /api/v1/trainer/sessions` (`LIST`)
- `POST /api/v1/trainer/sessions` (`CREATE`)
- `PATCH /api/v1/trainer/trainer_sessions/:id` (`UPDATE`)
- `DELETE /api/v1/trainer/trainer_sessions/:id` (`CANCEL`)
- `POST /api/v1/trainer/trainer_sessions/:id/attendance` (`MARK_ATTENDANCE` & `MARK_NO_SHOW`)
- `GET /api/v1/trainer/trainer_sessions/members` (`MEMBERS`)
- `GET /api/v1/trainer/trainer_sessions/booking-requests` (`BOOKING_REQUESTS`)
- `POST /api/v1/trainer/trainer_sessions/booking-requests/:id/accept` (`ACCEPT_BOOKING_REQUEST`)
- `POST /api/v1/trainer/trainer_sessions/booking-requests/:id/decline` (`DECLINE_BOOKING_REQUEST`)

All calls invoke `apiFetch<unknown>(...)` (zero double-wrapped `ApiResponse<T>`), validate envelopes with Zod, and throw typed `TrainerSessionsApiError` on failure envelopes.

## 8. Types and Response Shapes
Canonical `ApiResponse<T>` discriminated union validated with Zod (`StatusCodes.BAD_REQUEST` lower bound). MSW failure envelopes include `error`, `errorCode`, `statusCode`, `requestId`, and `data: null`.

## 9. Data Queries and Cache
TanStack Query v5 owns server state (`sessions`, `members`, `bookingRequests`, `kpiPeriod`). `resolveSessionsQueryScope()` supplies deterministic `{ tenantId, branchId, userId }` across reads and invalidations.

## 10. URL and Filter State
Date and quick type filter sync through `useTrainerCoachingSessionsFilters`; search, status, client, sort, and page stay responsive with immediate reset on filter changes.

## 11. UI Composition
`page.tsx` (Server Component) -> `TrainerSessionsMain` -> `TrainerCoachingSessionsSectionErrorBoundary` isolating `KPIs`, `BookingRequests`, and `ListSection`; modals (`Schedule`, `Edit`, `Attendance`, `LiveWorkout`) preserve full focus-trap and unsaved-changes behavior.

## 12. Forms and Validation
- `ScheduleModal` & `EditModal`: RHF v7 + Zod, `location` max 120, `room` max 80, `noUncheckedIndexedAccess`-safe date/time parsing, dirty close guards, `motion-reduce:hidden` spinners.
- `LiveWorkoutModal`: `newExerciseName` `maxLength={120}`, `notes` `maxLength={1000}`, mobile card stack + desktop set table.
- `FilterToolbar`: `search` `maxLength={120}`, logical CSS properties (`start`/`end`/`ps`/`pe`), `min-h-11` filter pills.

## 13. Actions and Mutations
All `POST`/`PATCH`/`DELETE` requests carry UUIDv4 `Idempotency-Key` generated once per intent and reused across retries. Cancel uses Type-to-Confirm.

## 14. Loading Empty Error and Not Found
Route files `loading.tsx`, `error.tsx`, and `not-found.tsx` plus section-level `TrainerCoachingSessionsSectionErrorBoundary` and `TrainerSessionsEmptyState`.

## 15. Accessibility and Responsive
44px touch targets (`min-h-11`, `min-w-11`), `z-30` modals, `z-40` tooltips/dropdowns, focus traps + Escape + focus return, `motion-reduce:hidden` spinner fallbacks, logical CSS properties, and `aria-hidden` icons. Live browser/`axe-core`/7-width checks remain `DEFERRED_TO_HOST_RUNTIME`.

## 16. Localization and Formatting
Locales live in `locales/coaching_sessions_{en,hi}.json` (`TRAINER_SESSIONS`, `TRAINER_INFRASTRUCTURE`, `TRAINER_SHELL`). EN/HI parity verified with matching placeholders (`TEXT_CS_*` scoped keys).

## 17. Security Privacy and Logging
- `sanitizeCsvCell()` neutralizes spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`) in CSV export.
- `TrainerInfrastructureUserSafeError` surfaces only verified `TrainerSessionsApiError` messages; raw JS/network/timeout `Error.message` suppressed.
- `buildSessionWhatsAppUrl()` strips non-digits before generating `https://wa.me/...`.
- Zero secrets, zero `localStorage`/`sessionStorage` business persistence, zero PII logs.

## 18. Tests and Regressions
22 Vitest + RTL + MSW test files cover API envelopes, KPI window derivation, forms, mutable idempotent mock handlers, booking requests, focus traps, route states, MSW CRUD + retry reuse + CSV flows, and security/safety/CSV/Hindi regressions. Playwright smoke spec lives in mirrored `playwright_E2E/`.

## 19. Dependency Manifest and Boundary
Zero cross-role or sibling business module imports. WET-local copies hold shared trainer primitives. Host `src/lib/trainerMockHandlers.ts` imports `TRAINER_SESSIONS_SESSION_STATUS` and fixtures from `mocks/fixtures/TrainerCoachingSessionsMockData.ts` (exports preserved). `useTrainerInfrastructureFeedback` uses `@/lib/toast` wrapper with `{ id }` deduplication.

## 20. Standalone Run and Mock Harness
Canonical MSW scenario registry: `mocks/scenarios/trainer_coaching_coaching_sessions.scenarios.ts` (`ACTIVE_RECORDS`, `EMPTY_DATA`, `SERVER_500_ERROR`, `NETWORK_TIMEOUT`, `UNAUTHORIZED_401`, `FORBIDDEN_403`) using `StatusCodes` and canonical `ApiFailure.error`.

## 21. Portability Guide
Copy `coaching_sessions/` with `contracts/`, `config/`, `locales/`, `mocks/`, and `tests/` into a compatible Next.js App Router host. Register `next-intl` namespace and run `npm run i18n:merge`, `tsc --noEmit`, Vitest, ESLint, build, and Playwright.

## 22. Verification and Definition of Done
- Source audit, safe repairs, standalone scratch `tsc --noEmit`, host `tsc --noEmit`, Vitest, ESLint, and `i18n:merge` are verified per the latest audit report.
- Host-runtime checks (`next build`, live backend CRUD/RBAC/CSRF, `/trainer/sessions` vs `/trainer/trainer_sessions/*` contract reconciliation, browser 7-width responsive, `axe-core`, Playwright E2E) remain `DEFERRED_TO_HOST_RUNTIME` / `CONTRACT_MISSING`.

### Gate 10 Reopen Fix Addendum — 2026-12-22
- Aligned `contracts/host-stubs.d.ts` 1:1 with real host `src/lib/api.ts`, `src/lib/session_identity.ts`, and `src/config/env.ts`.
- Fixed `TS2339` (`activeTenantId`/`gymId` missing on host `UserProfile`) in `utils/TrainerCoachingSessionsQueryScope.ts` while preserving deterministic `{ tenantId, branchId, userId }` slots.
- Normalized bare `text-secondary`, `hover:text-primary`, and `hover:text-danger` to `text-text-secondary`, `hover:text-primary-text`, and `hover:text-danger-text` across `LiveWorkoutExerciseCard`, `LiveWorkoutFooter`, `LiveWorkoutHeader`, `LiveWorkoutModal`, and `SearchableDropdown` (added `aria-hidden="true"` on `ChevronDown`).
- Removed `dark:[color-scheme:dark]` overrides from `EditModal`, `FilterToolbar`, and `ScheduleModal`.
- Replaced magic HTTP status codes with `StatusCodes` in `ApiBehavior.test.ts`, `useTrainerCoachingSessionsMutations.test.ts`, `MswBehavior.test.tsx`, `ApiResponseSchema.test.ts`, and `SecurityAndSafety.test.tsx`, adding `error` on failure envelopes.

### Unit 8 Combined FE+BE Parity Repair Addendum — 2026-12-29
- Prefixed all 10 `TRAINER_COACHING_SESSIONS_API` endpoints with `/api/v1` matching BE `@Controller('trainer')` 1:1.
- Replaced raw `sonner` import in `TrainerCoachingSessionsuseTrainerInfrastructureFeedback.ts` with `@/lib/toast` and added `@/lib/toast` & `@/lib/usePermissions` to `contracts/host-stubs.d.ts`.
- Added reactive `useSessionsQueryScope()` using `usePermissions()` across query, KPI, booking-request, and mutation hooks.
- Added payload-signature `Idempotency-Key` rotation on edited failed retries in `useTrainerCoachingSessionsActions.ts` and `useTrainerCoachingSessionsEditForm.ts`.
- Aligned `TrainerSessionsEditFormSchema` `location`/`room` bounds (`120`/`80`) with `CreateSessionDtoSchema` and BE `UpdateTrainerSessionDto`, and surfaced `errors.root.serverError.message` in `EditModal.tsx`.
- Upgraded MSW handlers & `replayTrainerMockMutation` to `/api/v1`, `201` on create, `400 VALIDATION.DTO.FAILED` with `error` + `validationErrors[]`, `X-Cache: IDEMPOTENCY_HIT`, and `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`.
- Remaining honest runtime/contract gaps: no `booking_requests` table (`GET` returns `[]`, `accept`/`decline` `404`), no group/online/recurrence columns (`filter=Group` `[]`), Redis/browser/live E2E checks `DEFERRED_TO_HOST_RUNTIME`.
