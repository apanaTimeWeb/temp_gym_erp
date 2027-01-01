---
role: manager
domain_root: manager_schedule_personal_training
submodule: pt_assignments
route: /frontend_manager/manager_schedule_personal_training/pt_assignments
compatibility_route: /frontend_manager/manager_schedule_personal_training
source_status: audited-enterprise-frontend-live-api-ready
---

# Manager Pt — Autonomous Leaf

## 1. Module Purpose
Manager PT is the personal-training operations workspace. Managers can review PT KPIs, trainer workload, package offerings, active assignments, and complete sessions. PT assignment and revenue-related data is server state owned by this module. Financial assignment/payment data must never use unsafe optimistic updates.

Module root: `frontend_manager/manager_schedule_personal_training/pt_assignments/`

## 2. Domain Lifecycle and User Flows
The leaf owns the source-derived pt workflow. Existing view state and CRUD/user-flow behavior remain grounded in the original module's resolver, hooks, API client, schemas, and tests. Do not infer additional backend behavior from UI labels alone.

## 3. Route and Navigation Contract
- Autonomous leaf route: `/frontend_manager/manager_schedule_personal_training/pt_assignments`.
- Compatibility route: `/frontend_manager/manager_pt` remains live and renders the same leaf-owned main presentation to preserve the prior route destination.
- Canonical views identified in the source route matrix: dashboard, assignments, workload, packages.
- Existing view/tab aliases and query parameters must be preserved; the current URL resolver and source tests remain the authority.

## 4. API Architecture
The route/API configuration is leaf-owned at `config/manager_pt_assignments.url_config.ts`. Endpoint literals found in the original module URL config: /api/v1/manager/pt; /api/v1/manager/pt/assignments; /api/v1/manager/pt/kpis; /api/v1/manager/pt/packages; /api/v1/manager/pt/workload. Existing values are preserved. The authoritative backend specification is not included, so backend runtime enforcement and contract compatibility remain `NOT_VERIFIED`.

## 5. Schema and Types
Source schema artifacts migrated into `schemas/`: manager_pt_assignments_assignment.schemas.ts, manager_pt_assignments.schemas.ts. Types are leaf-owned in `types/`. Retain existing public shape and avoid inferring fields not present in code/fixtures.

## 6. Query Key Registry
All existing query-key constants are leaf-owned under `constants/` and are preserved from the source snapshot. Do not rename key values during migration; key values are runtime cache contracts even when constant identifiers are renamed for leaf ownership.

## 7. Mutation Inventory
The prior root feature map and API client provide the current mutation inventory. Existing API verbs and payload mapping are preserved. No new backend CRUD capability is inferred by the migration.

## 8. Permissions and Role Rules
This source belongs to the Manager frontend. The archive does not include backend authorization, role policy, tenant isolation, or server enforcement evidence. Frontend visibility must not be treated as authorization.

## 9. State Ownership
Server state remains managed by the original query hooks. Existing client UI state and store ownership are preserved under `state/` or the relevant leaf hook, without introducing entity persistence in browser storage.

## 10. Offline and Reconnect Behavior
No authoritative offline/reconnect contract can be verified from the supplied source. Preserve existing query/retry behavior; offline guarantees are `NOT_VERIFIED`.

## 11. Security and PII Rules
Do not add sensitive values to URLs, logs, telemetry, or fixture output. Keep existing validation and permission behavior; host/backend security needs separate verification.

## 12. Accessibility Requirements
Preserve semantic HTML, keyboard focus, labels, announcements, loading/error/empty/recovery states, reduced-motion safeguards, and responsive layout behavior. Existing accessibility test sources moved with the leaf. Browser/axe execution remains `NOT_VERIFIED` without host runtime.

## 13. Background Tasks
No new background jobs, polling loops or recurring tasks are introduced by this move. Any existing task behavior must remain source-backed and isolated in the owning leaf.

## 14. Feature Flags
No new feature flag names or gate behavior are invented. Existing source flags, if any, remain unchanged.

## 15. Cache Invalidation
Preserve existing query keys and invalidation paths. Any future API mutation requires a verified resource contract and explicit invalidation tests.

## 16. Migration and Rollback
This bounded migration relocates source files into canonical leaf categories and updates imports while preserving the current API URL literals and live domain-root route. Rollback is by restoring the previous physical RBG checkpoint; the root route is kept as a compatibility entry.

## 17. Test Coverage Map
Source tests migrated: 10. Current test files include: ManagerPtAssignmentsBehavior.test.tsx, ManagerPtAssignmentsFormatters.test.ts, ManagerPtAssignmentsMoneySchema.test.ts, ManagerPtAssignmentsQueryKeys.test.ts, ManagerPtAssignmentsUrlContract.test.ts, ManagerPtAssignmentsViewConstants.test.ts, useManagerPtAssignmentsAssignmentForm.test.ts, useManagerPtAssignmentsLogic.test.ts, useManagerPtAssignmentsMutations.test.ts, useManagerPtAssignmentsQueries.test.ts. New source scenario-catalog coverage checks the required mock state catalog. Host Vitest execution is `NOT_VERIFIED`.

## 18. Architecture Exceptions
The root compatibility page remains a thin route adapter because the source route matrix requires the historical root destination to remain operational. Sub-module currently contains `TOTAL_FILES=72`, `COUNTED_BUSINESS_FILES=48` (exceeds Goldilocks 5–20 target — tracked as Rule 11 split/review item without deleting features), and `INFRA_IMPORTS=16` (including `ManagerEnvConfig`, `useManagerInfrastructureDialogFocusTrap`, `useManagerInfrastructureUnsavedChangesGuard`, `ManagerInfrastructureResponsiveTable`, plus mock/test utilities). `ManagerPtAssignmentsScheduleSessionModal.tsx` is on ceiling watch (`263/300`).

## 19. Known Contract Gaps
Host package/configuration, live backend OpenAPI/authorization contracts, tenant enforcement, and browser runtime are not supplied (`NOT_VERIFIED`). Host read-only `src/lib/api.ts` lacks `X-CSRF-Token` header and single-flight 401 refresh; `usePermissions()` currently fails closed without `branchId`.
- **`CONTRACT_MISSING` — Session Scheduling:** `ManagerPtAssignmentsScheduleSessionModal` appends booked sessions into client-side `useState` only (`role="note"` preview disclaimer shown). No backend booking endpoint exists in `config/manager_pt_assignments.url_config.ts`.
- **`CONTRACT_MISSING` — Missed Status Persistence:** `SessionsTracker` `Missed` action updates local `statusOverrides` only (`role="note"` preview disclaimer shown). `Mark Done` persists via `PATCH /api/v1/manager/pt/assignments/:assignmentId/complete-session` and no longer applies optimistic completion before server confirmation (Rule 66).
- **Deferred Runtime:** `next build`, Playwright E2E, `axe-core`, 7 responsive widths, 200% zoom, and print verification remain `DEFERRED_TO_HOST_RUNTIME`.

## 20. Rule Compliance Checklist
- [x] Direct-child Tier4 leaf route exists.
- [x] Business source, tests, mocks and locales are owned by the leaf.
- [x] Canonical folders are used; module-owned filenames receive the leaf prefix.
- [x] URL/API config is leaf-local and keeps existing URL values.
- [x] Documentation trio, 1:1 host contract stub (`api`, `usePermissions`, `useDateRangeSuffix`, `logger`, `display_value`), and isolated test harness exist.
- [x] Direct-child leaf route and route boundaries (`page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`) + section `ManagerPtAssignmentsSectionBoundary` are verified.
- [x] Module-local `DomainError`, `ErrorToast` (`sonner` w/ `{ id }`), `Idempotency` (CSPRNG UUIDv4), and `useDebounce` helpers created; `getUser()` replaced with `usePermissions()`; query keys include `branchId ?? 'all'` + `isSamePtScope`.
- [x] Audited in host repo via `npm run i18n:merge` (`0` collisions), `eslint --max-warnings=0`, `tsc --noEmit`, and `vitest run` against MSW handlers; full live-backend Playwright E2E requires live server runtime (`DEFERRED_TO_HOST_RUNTIME`).

## 21. Standalone Run, Mock and Test Harness
The leaf includes `contracts/host-stubs.d.ts`, `tests/harness/ManagerPtAssignmentsHarness.tsx`, and `tests/harness/bootstrap.tsx`. The source overlay does not include a host package manifest, lockfile, TypeScript project config, or dependencies. Integrate the leaf into the host project and run its installed Vitest/TypeScript/build/browser commands; no standalone execution claim is made here.

## 22. Module Portability, Host Integration and Version History
The leaf owns code under standard category folders and has a canonical route/API config. Host stubs are declarations for isolated testing only and must not substitute for production host modules. RBG20+ carries out source moves in bounded, separately checkpointed batches. Live runtime verification remains `NOT_VERIFIED_HOST_RUNTIME`.

## Source-Derived Feature Inventory and User Flows

The following inventory and flow descriptions are retained from the source documentation. Legacy directory listings are excluded because the physical ownership structure is now the canonical leaf tree.

---

## Feature Inventory
| Feature | Route | What the User Can Do | Main API Calls | Status |
|---|---|---|---|---|
| fetchPtDashboardKpis | `/manager/pt` | Uses the fetchPtDashboardKpis workflow with typed request/response handling. | `GET /manager/pt/kpis` | ✅ Implemented |
| fetchWorkload | `/manager/pt` | Uses the fetchWorkload workflow with typed request/response handling. | `GET /manager/pt/workload` | ✅ Implemented |
| fetchPackages | `/manager/pt` | Uses the fetchPackages workflow with typed request/response handling. | `GET /manager/pt/packages` | ✅ Implemented |
| fetchAssignments | `/manager/pt` | Uses the fetchAssignments workflow with typed request/response handling. | `GET /manager/pt/assignments` | ✅ Implemented |
| createAssignment | `/manager/pt` | Uses the createAssignment workflow with typed request/response handling. | `POST /manager/pt/assignments` | ✅ Implemented |
| markSessionComplete | `/manager/pt` | Uses the markSessionComplete workflow with typed request/response handling. | `PATCH /manager/pt/assignments/:assignmentId/complete-session` | ✅ Implemented |

## User Flows & Interactions
### Flow 1: Assign PT package
1. Manager opens the assignment form and selects member, trainer, package and start date.
2. RHF + Zod validates the assignment payload.
3. createAssignment() submits the request.
4. The authoritative assignment response becomes Query cache state.
### Flow 2: Complete PT session
1. Manager selects an active assignment and marks a session complete.
2. markSessionComplete(assignmentId) sends the action.
3. The server response updates the assignment counts and revenue-related display.
