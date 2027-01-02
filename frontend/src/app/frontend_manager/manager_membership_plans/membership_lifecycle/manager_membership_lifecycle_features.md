---
role: manager
domain_root: manager_plans
submodule: membership_lifecycle
route: /frontend_manager/manager_membership_plans/membership_lifecycle
compatibility_route: /frontend_manager/manager_membership_plans
source_status: migrated-source-host-runtime-not-verified
---

# Manager Plans — Autonomous Leaf

## 1. Module Purpose
Manager Plans is the membership plan administration workspace. Managers can browse plans, create/update/delete plans, review membership overview metrics, and request or perform membership lifecycle actions such as activate, renew, and freeze. Plan and membership data remains server state owned by this module. Financial or destructive lifecycle changes must use the confirmation flow and authoritative responses.

Module root: `frontend_manager/manager_plans/`

## 2. Domain Lifecycle and User Flows
The leaf owns the source-derived plans workflow. Existing view state and CRUD/user-flow behavior remain grounded in the original module's resolver, hooks, API client, schemas, and tests. Do not infer additional backend behavior from UI labels alone.

## 3. Route and Navigation Contract
- Autonomous leaf route: `/frontend_manager/manager_membership_plans/membership_lifecycle`.
- Compatibility route: `/frontend_manager/manager_plans` remains live and renders the same leaf-owned main presentation to preserve the prior route destination.
- Canonical views identified in the source route matrix: VIEW_PLANS, MEMBERSHIP_ACTIVATE, MEMBERSHIP_RENEW, MEMBERSHIP_FREEZE, EXPIRY_CHECK.
- Existing view/tab aliases and query parameters must be preserved; the current URL resolver and source tests remain the authority.

## 4. API Architecture
The route/API configuration is leaf-owned at `config/manager_membership_lifecycle.url_config.ts`. Endpoint literals verified 1:1 against `backend/src/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-controllers/`: `/api/v1/manager/plans`, `/api/v1/manager/plans/:id`, `/api/v1/manager/plans/change-requests`, `/api/v1/manager/plans/membership-overview`, `/api/v1/manager/plans/membership-activate`, `/api/v1/manager/plans/membership-renew`, `/api/v1/manager/plans/membership-freeze`, `/api/v1/manager/plans/membership-unfreeze`, `/api/v1/manager/plans/membership-cancel`, `/api/v1/manager/plans/membership-branch-transfer`. Dynamic `GET_ONE(id)` rejects empty/whitespace/`.`/`..` segments before `encodeURIComponent`.

## 5. Schema and Types
Source schema artifacts migrated into `schemas/`: manager_membership_lifecycle_change_request.schemas.ts, manager_membership_lifecycle_crud_form.schemas.ts, manager_membership_lifecycle_membership.schemas.ts, manager_membership_lifecycle_membership_forms.schemas.ts, manager_membership_lifecycle.schemas.ts. Types are leaf-owned in `types/`. Retain existing public shape and avoid inferring fields not present in code/fixtures.

## 6. Query Key Registry
Canonical query-key registry lives in `api/manager_membership_lifecycle.query_keys.ts` (`['manager_plans', tenantId ?? 'anon', branchId ?? 'all', userId ?? 'anon', ...]` when scoped) with `isSameMembershipLifecycleScope()` guarding `placeholderData`. Host `UserProfile` (`@/lib/usePermissions`) currently does not expose `branchId`, so hooks pass `branchId: null` (normalized to `'all'`).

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
Mutations invalidate only `ManagerMembershipLifecycleQueryKeys.scopedAll(scope)` (never global `.all`).

## 16. Migration and Rollback
This bounded migration relocates source files into canonical leaf categories and updates imports while preserving the current API URL literals and live domain-root route. Rollback is by restoring the previous physical RBG checkpoint; the root route is kept as a compatibility entry.

## 17. Test Coverage Map
Current verification: `38/38` Vitest suites (`61/61` tests) passed (`36/38` on initial parallel run while `tsc` competed for CPU, followed by `Behavior.test.tsx` `2/2` suites / `11/11` tests passing cleanly). Covers `ManagerMembershipLifecycleBehavior.test.tsx`, `ManagerMembershipLifecycleQueryKeys.test.ts` (`branchId: 'all'` & `isSameMembershipLifecycleScope`), `useManagerMembershipLifecycleQueries.test.ts`, `useManagerMembershipLifecycleMembershipQueries.test.ts`, `useManagerMembershipLifecycleCrudForm.test.ts`, `ManagerMembershipLifecycleFormatters.test.ts` (`0`/`False`/`True`/`NaN`/`JPY`/`KWD`), and all contract/scenario suites. Browser/Playwright/`axe-core` execution remains `DEFERRED_TO_HOST_RUNTIME`.

## 18. Architecture Exceptions
The root compatibility page remains a thin route adapter because the source route matrix requires the historical root destination to remain operational. **Rule 11 split finding:** `COUNTED_BUSINESS_FILES=44` (`>25`) covering Plan Catalog CRUD + Membership Lifecycle (activate/renew/freeze/expiry); splitting requires a separately reviewed ownership/route migration plan. Residual shared infra imports remain (`ManagerEnvConfig`, `useManagerInfrastructureDialogFocusTrap`, `useManagerInfrastructureUnsavedChangesGuard`, `useManagerInfrastructureDebounce`, `ManagerInfrastructureFromManagerMinorUnits`, `ManagerInfrastructureToManagerMinorUnits`, `ManagerInfrastructureResponsiveTable`, `ManagerInfrastructureMockApiUrl`, `ManagerSearchableDropdown`, `CopyButton`, `ManagerConfirmProvider`, `RouteErrorProps`).

## 19. Known Contract Gaps
- Backend OpenAPI spec, RBAC grants, and tenant/branch enforcement remain `NOT_VERIFIED`.
- Host read-only `src/lib/api.ts` lacks `X-CSRF-Token` header and single-flight 401 refresh; host `src/lib/usePermissions.ts` fails closed and exposes no `branchId`.
- `CopyButton` desktop touch target (`<44px`) lives in host `src/components/ui/CopyButton.tsx`.
- Live browser runtime, `next build`, Playwright E2E, `axe-core`, 7 responsive widths, and 200% zoom remain `DEFERRED_TO_HOST_RUNTIME`.

## 20. Rule Compliance Checklist
- [x] Direct-child Tier4 leaf route exists (`TOTAL_FILES=79`, `COUNTED_BUSINESS_FILES=44` — Rule 11 split finding open).
- [x] Business source, tests, mocks, and EN/HI locales (`135/135` keys) are owned by the leaf.
- [x] Static hygiene clean: `tsc --noEmit` (`0`), `eslint` (`0`), `i18n:merge` (`143` sources, `0` collisions), `BOM_COUNT=0`, `STATIC_HITS=0`, `CEILING_WATCH=0`.
- [x] Dead `getUser()` eliminated from both query hooks; `branchId ?? 'all'` + `isSameMembershipLifecycleScope()` + `scopedAll(scope)` invalidation applied.
- [x] Module-local `DomainError`, `ErrorToast` (`sonner` w/ `{ id }`), `Idempotency` (CSPRNG UUIDv4), and `SectionBoundary` added.
- [x] Opacity hack `border-danger/30 bg-danger-subtle` fixed to `border-danger bg-danger-bg`; `noValidate` on all forms; clickable Submit + inline validation on `RequestChangeModal`; `StatusCodes` in mock handlers/scenarios; 1:1 `contracts/host-stubs.d.ts` & `Harness.tsx` updated.
- [ ] Rule 11 split (`44` files `>25`), backend OpenAPI/RBAC, and host `src/lib/api.ts` CSRF/401 remain open.
- [ ] Live browser/`next build`/Playwright/`axe-core` execution remains `DEFERRED_TO_HOST_RUNTIME`.

## 21. Standalone Run, Mock and Test Harness
The leaf includes `contracts/host-stubs.d.ts`, `tests/harness/ManagerMembershipLifecycleHarness.tsx`, and `tests/harness/bootstrap.tsx`. The source overlay does not include a host package manifest, lockfile, TypeScript project config, or dependencies. Integrate the leaf into the host project and run its installed Vitest/TypeScript/build/browser commands; no standalone execution claim is made here.

## 22. Module Portability, Host Integration and Version History
The leaf owns code under standard category folders and has a canonical route/API config. Host stubs are declarations for isolated testing only and must not substitute for production host modules. RBG20+ carries out source moves in bounded, separately checkpointed batches. Live runtime verification remains `NOT_VERIFIED_HOST_RUNTIME`.

## Source-Derived Feature Inventory and User Flows

The following inventory and flow descriptions are retained from the source documentation. Legacy directory listings are excluded because the physical ownership structure is now the canonical leaf tree.

---

## Feature Inventory
| Feature | Route | What the User Can Do | Main API Calls | Status |
|---|---|---|---|---|
| fetchPlans | `/manager/plans` | Uses the fetchPlans workflow with typed request/response handling. | `GET /manager/plans` | ✅ Implemented |
| fetchPlanById | `/manager/plans` | Uses the fetchPlanById workflow with typed request/response handling. | `GET /manager/plans/:id` | ✅ Implemented |
| createPlan | `/manager/plans` | Uses the createPlan workflow with typed request/response handling. | `POST /manager/plans` | ✅ Implemented |
| updatePlan | `/manager/plans` | Uses the updatePlan workflow with typed request/response handling. | `PATCH /manager/plans/:id` | ✅ Implemented |
| deletePlan | `/manager/plans` | Uses the deletePlan workflow with typed request/response handling. | `DELETE /manager/plans/:id` | ✅ Implemented |
| createChangeRequest | `/manager/plans` | Uses the createChangeRequest workflow with typed request/response handling. | `POST /manager/plans/change-requests` | ✅ Implemented |
| fetchMembershipOverview | `/manager/plans` | Uses the fetchMembershipOverview workflow with typed request/response handling. | `GET /manager/plans/membership-overview` | ✅ Implemented |
| activateMembership | `/manager/plans` | Uses the activateMembership workflow with typed request/response handling. | `POST /manager/plans/membership-activate` | ✅ Implemented |
| renewMembership | `/manager/plans` | Uses the renewMembership workflow with typed request/response handling. | `POST /manager/plans/membership-renew` | ✅ Implemented |
| freezeMembership | `/manager/plans` | Uses the freezeMembership workflow with typed request/response handling. | `POST /manager/plans/membership-freeze` | ✅ Implemented |

## User Flows & Interactions
### Flow 1: Manage plans
1. Manager opens the plan grid and loads the paginated plan list.
2. Create/edit actions validate through the module form/schema.
3. CRUD mutations send the request and reconcile the plan cache from the backend response.
### Flow 2: Process membership action
1. Manager opens a member-plan context and selects activate/renew/freeze or change-request.
2. The dedicated membership API sends the typed payload.
3. The backend response and message drive the UI; no optimistic destructive update is used.

## Audit & Deep Business-Logic Parity Repair (2027-01-02)
- **URL path-segment safety:** `config/manager_membership_lifecycle.url_config.ts` `GET_ONE(id)` fails closed on empty/whitespace/`.`/`..` identifiers.
- **Blacklist & backdated unfreeze parity with backend:**
  - `hooks/useManagerMembershipLifecycleMembershipForms.ts`: excludes `BLACKLISTED` members from `memberOptions` (Activate & Renew).
  - `components/ManagerMembershipLifecycleActionsPanel.tsx`: excludes `BLACKLISTED` members from `frozenOptions` (Unfreeze) while keeping Cancel available for blacklisted members' active/frozen/pending subscriptions (matching BE `transitions.service.ts`); adds `min={selectedFrozenMember?.freezeFrom ?? undefined}` and inline `VALIDATION_UNFREEZE_BEFORE_FREEZE` guard before confirm/mutation; adds `aria-invalid`/`aria-describedby` and clears stale alerts on input change.
- **i18n & Table a11y:** localized hardcoded Coupon Code labels/placeholders in `components/ManagerMembershipLifecycleTabs.tsx` (`COPY_COUPON_CODE_OPTIONAL`, `COPY_COUPON_CODE_PLACEHOLDER` in EN/HI); added `aria-invalid`/`aria-describedby` on coupon inputs and `scope="col"` on all 8 `<th>` headers in Renew & Expiry tables.
- **Regression tests:** expanded `ManagerMembershipLifecycleUrlContract.test.ts` (`UNFREEZE`/`CANCEL`/`TRANSFER` + dot-segment guards) and added `ManagerMembershipLifecycleActionsPanel.test.tsx`.
- **Remaining honest `⚠️` gaps:** `COUNTED_BUSINESS_FILES=44` (`>25`, split requires approved route plan), shared `manager_infrastructure` helpers, host `src/lib/api.ts` CSRF/401, live Redis (`127.0.0.1:6379` down), browser/Playwright/`axe-core` runtime (`DEFERRED_TO_HOST_RUNTIME`).
