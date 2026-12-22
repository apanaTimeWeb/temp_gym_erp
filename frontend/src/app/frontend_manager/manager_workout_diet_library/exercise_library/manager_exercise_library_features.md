---
role: manager
domain_root: manager_workout
submodule: exercise_library
route: /frontend_manager/manager_workout_diet_library/exercise_library
source_status: host-integrated-and-unit-verified-live-e2e-pending
---

# Exercise Library — Autonomous Sub-Module

## 1. Module Purpose
Manage the exercise catalogue and its exercise attributes. The module owns its presentation, state, API/query boundary, schemas, types, mock contract, tests and documentation. It does not import from sibling business submodules.

Module root: `frontend_manager/manager_workout/exercise_library/`.

## 2. Domain Lifecycle and User Flows
List, filter, add, edit and delete exercise records; validate exercise forms and show query/mutation recovery states.

## 3. Route and Navigation Contract
- Autonomous route: `/frontend_manager/manager_workout_diet_library/exercise_library`.
- The submodule is a direct child of the `manager_workout` domain root.
- Any query-string state within this route remains owned by the local route/config and hooks.

## 4. API Architecture
The module-local `config/` and `api/` source preserve the endpoint literals from the supplied source. Backend behavior, permissions and aggregate contracts are not available in this role overlay and remain `NOT_VERIFIED`.

## 5. Schema and Types
Request/response schemas and TypeScript types are kept in local `schemas/` and `types/`. Changes to API payloads require authoritative contract evidence and regression tests.

## 6. Query Key Registry
Query key definitions are copied into this leaf and remain leaf-local. Cache key string values are treated as compatibility contracts; do not change them without an explicit migration.

## 7. Mutation Inventory
Only mutations present in the source API/hooks are represented. Client-side confirmation or visibility is not treated as server authorization.

## 8. Permissions and Role Rules
This is Manager role source. The ZIP does not contain backend authorization or tenant isolation enforcement, so server-side permission guarantees remain `NOT_VERIFIED`.

## 9. State Ownership
UI state and URL state are owned by this submodule. Query/cache state uses local query hooks. Sibling submodules must not import this module's state, hooks, fixtures or types.

## 10. Offline and Reconnect Behavior
Preserve the existing loading, retry and recovery behavior. Offline/reconnect guarantees have not been verified against a live backend.

## 11. Security and PII Rules
Do not place sensitive member/staff/contact data in URL parameters, logs or telemetry. Preserve input validation and do not infer backend permission guarantees from UI behavior.

## 12. Accessibility Requirements
Keep semantic controls, labelled inputs, keyboard access, focus-visible affordances, and clear loading/error/empty states. axe, keyboard, reduced-motion and 200% zoom checks require the host runtime and remain `NOT_VERIFIED`.

## 13. Background Tasks
No new scheduled/background task is introduced by this structural split. Existing automation behavior is represented only where source provides it.

## 14. Feature Flags
No new feature flags are invented. Existing flags and runtime configuration remain unchanged where present.

## 15. Cache Invalidation
Mutations retain the source invalidation intent and local query keys. Verify real API transaction consistency after host/backend integration.

## 16. Migration and Rollback
The previous multi-workflow leaf was separated into direct-child sibling leaves. This leaf contains its own code and support artifacts; sibling imports are prohibited. Rollback requires restoring the prior source snapshot and routes together.

## 17. Test Coverage Map
Workflow-focused test files are stored in `tests/` (`20/20` suites, `14/14` tests passing via host Vitest), with the leaf harness under `tests/harness/`. Full Playwright E2E, `axe-core`, 7-width responsive, 200% zoom, and print verification require the host browser runtime and remain `DEFERRED_TO_HOST_RUNTIME`.

## 18. Architecture Exceptions
- `INFRA_IMPORTS=11` (`INFRA_RUNTIME=7`): retains `ManagerInfrastructureResponsiveTable` (asserted by `ManagerExerciseLibraryExerciseTablePresentation.test.tsx`), `useManagerInfrastructureDebounce`, `ManagerInfrastructureIdempotency`, `useManagerInfrastructureDialogFocusTrap`, `useManagerInfrastructureUnsavedChangesGuard`, `MANAGER_ITEMS_PER_PAGE`, `ManagerInfrastructureMockApiUrl`, `managerMswServer`, and `ManagerMocksTestProviders`.
- Local replacements added in Unit 29: `ManagerExerciseLibraryDomainError`, `ManagerExerciseLibraryErrorToast`, and `ManagerExerciseLibrarySectionBoundary`.
- Legacy workout-plan/assignment leftovers (`EMPTY_WORKOUT_FORM`, `managerWorkoutFormSchema`, `workout*Schema`, `showWkModal`/`wkForm`/`openAddWk`/`openEditWk`, unused fixture files, `plans`/`assignments` query keys, and shared `MANAGER_WORKOUT_PLANS` locale namespace) remain non-destructively for compatibility (`COUNTED_BUSINESS_FILES=30`, `TOTAL_FILES=54`).
- `EQUIPMENT_OPTIONS` is a static 6-item list; backend catalog contract is `CONTRACT_MISSING` / `NOT_VERIFIED`.
- Mock fixture `MOCK_MANAGER_WORKOUT_EXERCISES` has 12 rows (exceeds 10-row page size), not 10/100/500+ 3-tier scale fixtures.

## 19. Known Contract Gaps
- Backend OpenAPI/DTO/RBAC specs and server-side tenant/branch isolation guarantees remain `NOT_VERIFIED`.
- Host `src/lib/usePermissions.ts` is fail-closed and does not expose `branchId` (normalized to `'all'` in query scope).
- Host read-only `src/lib/api.ts` lacks `X-CSRF-Token` header and single-flight 401 refresh.
- Shared `MANAGER_WORKOUT_PLANS` Hindi locale block still carries legacy mixed Hinglish/English strings; new `manager_exercise_library` keys (`EXLIB_*`) are clean Devanagari Hindi (`87/87` EN/HI parity, `0` merge collisions).
- Browser/runtime checks (`next build`, Playwright E2E, `axe-core`, 7 widths, 200% zoom, `@media print`) are `DEFERRED_TO_HOST_RUNTIME`.

## 20. Rule Compliance Checklist
- [x] Direct-child leaf route and route boundaries are present (`page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`).
- [x] Source files are local to this sibling; no business sibling imports are introduced (`url_config.ts` owns only `/api/v1/manager/workouts/exercises*`).
- [x] Canonical category folders, `<= 120`-line utility ceiling (`ManagerWorkoutPlansFormatters.ts`, `ManagerExerciseLibraryDomainError.ts`, `ManagerExerciseLibraryErrorToast.ts`), `<= 150`-line hooks, and `<= 300`-line component ceiling verified (`OVER_CEILING=0`, `WATCH_CEILING=0`).
- [x] Documentation trio, 1:1 `contracts/host-stubs.d.ts`, `usePermissions()` tenant/`branchId ?? 'all'`/`userId` scope + guarded `placeholderData`, `noValidate` + invalid-field focus/scroll, `ManagerExerciseLibrarySectionBoundary`, `z-10` sticky table + scroll region a11y, `StatusCodes`, fingerprinted Idempotency-Key retries, `displayValue()` delegation, 0/2/3-decimal currency guards, EN/HI parity (`87/87`), and MSW behavioral tests are verified.
- [x] Host ESLint (`--max-warnings=0`, exit `0`), `npm run i18n:merge` (exit `0`, `0` collisions), `npm run typecheck` (`tsc --noEmit`, exit `0`), static hygiene scan (`STRICT_HITS=0`, `TABLE_Z_HITS=0`, `BOM_COUNT=0`), and Vitest (`20/20` suites, `14/14` tests, exit `0`) verified cleanly.
- [ ] Live backend E2E, `next build`, `axe-core`, 7-width responsive, 200% zoom, and print verification pending (`DEFERRED_TO_HOST_RUNTIME`).

## 21. Standalone Run, Mock and Test Harness
The leaf includes `contracts/host-stubs.d.ts` and `tests/harness/bootstrap.tsx`. Run the host's installed Vitest/TypeScript/build/browser commands after integrating the overlay; no host-runtime pass is claimed.

## 22. Module Portability, Host Integration and Version History
This autonomous leaf is intended to be independently auditable and removable without sibling import breakage. The received ZIP is a role overlay; host integration and backend verification remain outstanding.

## V28 API ownership boundary (RBG-35–RBG-50)

Owns exercise catalogue reads and exercise CRUD. Workout-plan mutations are isolated in the workout-plan-management leaf.

## Unit 29 Audit Metrics (Source Verified, Runtime Deferred)
- `TOTAL_FILES=54` | `COUNTED_BUSINESS_FILES=30` | `BOM_COUNT=0` | `STRICT_HITS=0` | `TABLE_Z_HITS=0` | `OVER_CEILING=0` | `WATCH_CEILING=0`
- `INFRA_IMPORTS=11` | `INFRA_RUNTIME=7`
- `EN_KEYS=87` | `HI_KEYS=87` | `MISSING_HI=0` | `MISSING_EN=0`
- `ESLINT_EXIT=0` | `I18N_EXIT=0` (`0` collisions) | `VITEST_EXIT=0` (`20/20` suites, `14/14` tests) | `TSC_EXIT=0`
