---
role: manager
domain_root: manager_library
submodule: library_diet_plans
route: /frontend_manager/manager_workout_diet_library/library_diet_plans
compatibility_route: /frontend_manager/manager_workout_diet_library
source_status: host-integrated-and-unit-verified-live-e2e-pending
---

# Manager Library — Autonomous Leaf

## 1. Module Purpose
Manager Library is the branch content library for reusable diet plans and exercises. Managers can search and page through exercises and diet plans, create/update/delete library entries, and use those records from member workflows. The module owns all library fixtures and MSW handlers. Backend-driven diet-plan and exercise data must never be duplicated as component constants.

Module root: `frontend_manager/manager_library/`

## 2. Domain Lifecycle and User Flows
The leaf owns the source-derived library workflow. Existing view state and CRUD/user-flow behavior remain grounded in the original module's resolver, hooks, API client, schemas, and tests. Do not infer additional backend behavior from UI labels alone.

## 3. Route and Navigation Contract
- Autonomous leaf route: `/frontend_manager/manager_workout_diet_library/library_diet_plans`.
- Compatibility route: `/frontend_manager/manager_library` remains live and renders the same leaf-owned main presentation to preserve the prior route destination.
- Canonical views identified in the source route matrix: diet, exercises.
- Existing view/tab aliases and query parameters must be preserved; the current URL resolver and source tests remain the authority.

## 4. API Architecture
The route/API configuration is leaf-owned at `config/manager_library_diet_plans.url_config.ts`. Endpoint literals found in the original module URL config: /api/v1/manager/library; /api/v1/manager/library/diet-plans; /api/v1/manager/library/exercises. Existing values are preserved. The authoritative backend specification is not included, so backend runtime enforcement and contract compatibility remain `NOT_VERIFIED`.

## 5. Schema and Types
Source schema artifacts migrated into `schemas/`: manager_library_diet_plans_diet_form.schemas.ts, manager_library_diet_plans_exercise_form.schemas.ts, manager_library_diet_plans.schemas.ts. Types are leaf-owned in `types/`. Retain existing public shape and avoid inferring fields not present in code/fixtures.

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
Source tests: `32/32` Vitest suites, `43/43` tests passing (`VITEST_EXIT=0`). Covers UI flows, MSW handlers/scenarios, idempotency retries, Clear Filters recovery, schemas, query keys, formatters, and co-located hooks (`tests/harness/`). Live Playwright E2E, `axe-core`, 7-width responsive, 200% zoom, and print verification remain `DEFERRED_TO_HOST_RUNTIME`.

## 18. Architecture Exceptions
- **Rule 11 / Split Review (`COUNTED_BUSINESS_FILES=53` > `25`):** Contains 3 operational workflows inside one submodule — Diet Plans CRUD, Exercises CRUD, and Trainer Deletion Requests approval queue — plus overlapping `exercises` CRUD endpoint (`/api/v1/manager/library/exercises`) vs sibling `exercise_library` (`/api/v1/manager/workouts/exercises`, `CONTRACT_CONFLICT` / backend reconciliation required). Preserved non-destructively; requires explicit product/architecture approval before splitting or merging.
- **Toast (Rule 82):** `ManagerLibraryDietPlansLocalToast.tsx` renders an inline custom toast banner instead of `sonner` `toast.*(..., { id })`; preserved non-destructively to avoid breaking `useManagerLibraryDietPlansUiStore` & `ManagerLibraryDietPlansContent`.
- **Rule 3B.1:** Static option lists `GOALS`, `MANAGER_LIBRARY_DIET_PLANS_EXERCISE_CATEGORIES`, and `MANAGER_LIBRARY_DIET_PLANS_EXERCISE_DIFFICULTIES` exist; backend catalog contract is `CONTRACT_MISSING` / `NOT_VERIFIED`.
- **Infra Imports:** `INFRA_IMPORTS=4` (tests/mocks only), **`INFRA_RUNTIME=0`**.
- **Mock Scale:** Fixtures provide representative records, not 10/100/500+ 3-tier scale files.

## 19. Known Contract Gaps
- Backend OpenAPI/DTO/RBAC specs and server-side tenant/branch isolation enforcement remain `NOT_VERIFIED`.
- Endpoint overlap between `/api/v1/manager/library/exercises` and sibling `/api/v1/manager/workouts/exercises` requires backend contract verification.
- Host `src/lib/usePermissions.ts` is fail-closed and does not expose `branchId` (normalized to `'all'` in query scope).
- Host read-only `src/lib/api.ts` lacks `X-CSRF-Token` header and single-flight 401 refresh.
- Existing `manager_library_diet_plans_hi.json` carries legacy mixed Hinglish/English strings in older keys; new `LDP_BOUNDARY_*` keys are clean Devanagari Hindi (`108/108` EN/HI parity, `0` merge collisions).
- Browser/runtime checks (`next build`, Playwright E2E, `axe-core`, 7 widths, 200% zoom, `@media print`) are `DEFERRED_TO_HOST_RUNTIME`.

## 20. Rule Compliance Checklist
- [x] Direct-child Tier4 leaf route and route boundaries exist (`page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`).
- [x] Business source, tests, mocks and locales are owned by the leaf (`url_config.ts` owns `/api/v1/manager/library*`, `INFRA_RUNTIME=0`, `INFRA_IMPORTS=4`).
- [x] Canonical folders, `STRICT_HITS=0`, `TABLE_Z_HITS=0`, `BOM_COUNT=0`, `OVER_CEILING=0`, `WATCH_CEILING=0`.
- [x] 1:1 `contracts/host-stubs.d.ts`, `usePermissions()` tenant/`branchId ?? 'all'`/`userId` scope + guarded `placeholderData`, `ManagerLibraryDietPlansSectionBoundary`, `DeletionRequestsView` error+Retry state, `tablist` Arrow/Home/End nav + `aria-controls`, card `onKeyDown` target guard, `noValidate` + invalid-field focus/scroll + exercise field error wiring, Zod `.trim()`/`.max()` parity, `StatusCodes`, `displayValue()` delegation, fingerprinted `Idempotency-Key` retries, EN/HI parity (`108/108`), and MSW behavioral tests verified.
- [x] Host ESLint (`--max-warnings=0`, exit `0`), `npm run i18n:merge` (exit `0`, `0` collisions), `npm run typecheck` (`tsc --noEmit`, exit `0`), and Vitest (`32/32` suites, `43/43` tests, exit `0`) verified cleanly.
- [ ] Live backend E2E, `next build`, `axe-core`, 7-width responsive, 200% zoom, and print verification pending (`DEFERRED_TO_HOST_RUNTIME`).

## 21. Standalone Run, Mock and Test Harness
The leaf includes `contracts/host-stubs.d.ts`, `tests/harness/ManagerLibraryDietPlansHarness.tsx`, and `tests/harness/bootstrap.tsx`. The source overlay does not include a host package manifest, lockfile, TypeScript project config, or dependencies. Integrate the leaf into the host project and run its installed Vitest/TypeScript/build/browser commands; no standalone execution claim is made here.

## 22. Module Portability, Host Integration and Version History
The leaf owns code under standard category folders and has a canonical route/API config. Host stubs are declarations for isolated testing only and must not substitute for production host modules. RBG20+ carries out source moves in bounded, separately checkpointed batches. Live runtime verification remains `NOT_VERIFIED_HOST_RUNTIME`.

## Source-Derived Feature Inventory and User Flows

The following inventory and flow descriptions are retained from the source documentation. Legacy directory listings are excluded because the physical ownership structure is now the canonical leaf tree.

---

## Feature Inventory
| Feature | Route | What the User Can Do | Main API Calls | Status |
|---|---|---|---|---|
| fetchExercises | `/manager/library` | Uses the fetchExercises workflow with typed request/response handling. | `GET /manager/library/exercises` | ✅ Implemented |
| createExercise | `/manager/library` | Uses the createExercise workflow with typed request/response handling. | `POST /manager/library/exercises` | ✅ Implemented |
| updateExercise | `/manager/library` | Uses the updateExercise workflow with typed request/response handling. | `PATCH /manager/library/exercises/:id` | ✅ Implemented |
| deleteExercise | `/manager/library` | Uses the deleteExercise workflow with typed request/response handling. | `DELETE /manager/library/exercises/:id` | ✅ Implemented |
| fetchDietPlans | `/manager/library` | Uses the fetchDietPlans workflow with typed request/response handling. | `GET /manager/library/diet-plans` | ✅ Implemented |
| createDietPlan | `/manager/library` | Uses the createDietPlan workflow with typed request/response handling. | `POST /manager/library/diet-plans` | ✅ Implemented |
| updateDietPlan | `/manager/library` | Uses the updateDietPlan workflow with typed request/response handling. | `PATCH /manager/library/diet-plans/:id` | ✅ Implemented |
| deleteDietPlan | `/manager/library` | Uses the deleteDietPlan workflow with typed request/response handling. | `DELETE /manager/library/diet-plans/:id` | ✅ Implemented |

## User Flows & Interactions
### Flow 1: Manage diet plans
1. Manager switches to diet plans and searches the library.
2. fetchDietPlans(params) sends server-side search and pagination.
3. MSW filters the diet-plan fixtures and returns the total.
4. The diet grid renders the page and the edit/delete actions reconcile the query cache.
### Flow 2: Manage exercises
1. Manager searches the exercise library.
2. fetchExercises(params) loads the server-backed list.
3. Create/update/delete actions use the module API and Zod schemas.
4. The response becomes the new Query cache source of truth.

## Unit 30 Audit Metrics (Source Verified, Runtime Deferred)
- `TOTAL_FILES=81` | `COUNTED_BUSINESS_FILES=53` | `BOM_COUNT=0` | `STRICT_HITS=0` | `TABLE_Z_HITS=0` | `OVER_CEILING=0` | `WATCH_CEILING=0`
- `INFRA_IMPORTS=4` | `INFRA_RUNTIME=0`
- `EN_KEYS=108` | `HI_KEYS=108` | `MISSING_HI=0` | `MISSING_EN=0`
- `ESLINT_EXIT=0` | `I18N_EXIT=0` (`0` collisions) | `VITEST_EXIT=0` (`32/32` suites, `43/43` tests) | `TSC_EXIT=0`
