---
role: manager
domain_root: manager_members
submodule: members_directory
route: /frontend_manager/manager_members/members_directory
compatibility_route: /frontend_manager/manager_members
source_status: migrated-source-host-runtime-not-verified
---

# Manager Members — Autonomous Leaf

## 1. Module Purpose
Manager Members is the central branch member lifecycle workspace. Managers can search, filter, sort and paginate members, inspect a member profile, create/update/delete members, renew memberships, record payments, assign trainers/diet/workouts, and send member communications. The module owns its member API contract, snapshots, fixtures and handlers. It does not import business logic from other role roots.

Module root: `frontend_manager/manager_members/`

## 2. Domain Lifecycle and User Flows
The leaf owns the source-derived members workflow. Existing view state and CRUD/user-flow behavior remain grounded in the original module's resolver, hooks, API client, schemas, and tests. Do not infer additional backend behavior from UI labels alone.

## 3. Route and Navigation Contract
- Autonomous leaf route: `/frontend_manager/manager_members/members_directory`.
- Compatibility route: `/frontend_manager/manager_members` remains live and renders the same leaf-owned main presentation to preserve the prior route destination.
- Canonical views identified in the source route matrix: list, member-profile.
- Existing view/tab aliases and query parameters must be preserved; the current URL resolver and source tests remain the authority.

## 4. API Architecture
The route/API configuration is leaf-owned at `config/manager_members_directory.url_config.ts`. Endpoint literals found in the original module URL config: /api/v1/manager/members; /api/v1/manager/members/diet-plans; /api/v1/manager/members/export; /api/v1/manager/members/plans; /api/v1/manager/members/stats; /api/v1/manager/members/trainers; /api/v1/manager/members/workouts. Existing values are preserved. The authoritative backend specification is not included, so backend runtime enforcement and contract compatibility remain `NOT_VERIFIED`.

## 5. Schema and Types
Source schema artifacts migrated into `schemas/`: manager_members_directory_entity.schemas.ts, manager_members_directory_form.schemas.ts, manager_members_directory_renew_form.schemas.ts, manager_members_directory.schemas.ts. Types are leaf-owned in `types/`. Retain existing public shape and avoid inferring fields not present in code/fixtures.

## 6. Query Key Registry
Canonical query-key registry lives in `api/manager_members_directory.query_keys.ts` (`['manager_members', tenantId ?? 'anon', branchId ?? 'all', userId ?? 'anon', ...]` when scoped) with `isSameMemberScope()` guarding `placeholderData`. Host `UserProfile` (`@/lib/usePermissions`) currently does not expose `branchId`, so hooks pass `branchId: null` (normalized to `'all'`).

## 7. Mutation Inventory
The prior root feature map and API client provide the current mutation inventory. Existing API verbs and payload mapping are preserved. No new backend CRUD capability is inferred by the migration.

Current mutation contract clarification: renewal is orchestrated by the member hook as a member update followed by payment recording; trainer assignment follows the current member hook/API payload path. Documentation does not promise a dedicated renewal or trainer-assignment endpoint unless it is explicitly present in the route/API registry.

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
Mutations and toolbar refresh invalidate `ManagerMembersDirectoryQueryKeys.scopedAll(scope)` instead of global `.all`, keeping cache reconciliation scoped to the active tenant/branch/user.

## 16. Migration and Rollback
This bounded migration relocates source files into canonical leaf categories and updates imports while preserving the current API URL literals and live domain-root route. Rollback is by restoring the previous physical RBG checkpoint; the root route is kept as a compatibility entry.

## 17. Test Coverage Map
Current verification: `61/61` Vitest suites (`102/102` tests) passed (`VITEST_EXIT=0`), including `ManagerMembersDirectoryBehavior.test.tsx`, `ManagerMembersDirectoryQueryKeys.test.ts` (`branchId: 'all'` & `isSameMemberScope`), `useManagerMembersDirectoryQueries.test.ts` (`usePermissions()`, guarded `placeholderData`), `ManagerMembersDirectoryFormatters.test.ts` (`0`/`False`/`True`/`NaN`/`JPY`/`KWD` + `LocalFromMinorUnits` precision parity), and all hook/contract/scenario suites. Browser/Playwright/`axe-core` execution remains `DEFERRED_TO_HOST_RUNTIME`.

## 18. Architecture Exceptions
The root compatibility page remains a thin route adapter because the source route matrix requires the historical root destination to remain operational. **Rule 11 split finding:** `COUNTED_BUSINESS_FILES=93` (`>25`) covering member CRUD, profile (overview/attendance/payments/diet/workout), renewal, payment recording, messaging, thermal receipt printing, and export; splitting requires a separately reviewed route/ownership migration plan. Five role-local/shared UI infra imports remain (`DialogFocusTrap`, `ResponsiveTable`, `ManagerSearchableDropdown`, `ManagerPagination`, `ManagerTableSkeleton`, `CopyButton`, `ManagerConfirmProvider`).

## 19. Known Contract Gaps
- Backend OpenAPI spec, RBAC grants, and tenant/branch enforcement remain `NOT_VERIFIED`.
- Host read-only `src/lib/api.ts` lacks `X-CSRF-Token` header and single-flight 401 refresh; host `src/lib/usePermissions.ts` fails closed and exposes no `branchId`.
- `freezeMember(isFrozen, freezeUntil)` includes `freezeUntil` in the idempotency fingerprint but does not forward `freezeUntil` in the PATCH payload (backend DTO field unconfirmed).
- `MEMBER_EXPORT_FORMATS` labels (`Export CSV`, `Export PDF`) remain hardcoded EN strings in `manager_members_directory_shared.constants.ts`.
- `CopyButton` desktop touch target (`<44px`) lives in host `src/components/ui/CopyButton.tsx`.
- Live browser runtime, `next build`, Playwright E2E, `axe-core`, 7 responsive widths, and 200% zoom are `DEFERRED_TO_HOST_RUNTIME`.

## 20. Rule Compliance Checklist
- [x] Direct-child Tier4 leaf route exists (`TOTAL_FILES=141`, `COUNTED_BUSINESS_FILES=93` — Rule 11 split finding open).
- [x] Business source, tests, mocks, and EN/HI locales (`347/347` keys) are owned by the leaf.
- [x] Static hygiene clean: `tsc --noEmit` (`0`), `eslint` (`0`), `i18n:merge` (`143` sources, `0` collisions), `vitest` (`61/61` suites, `102/102` tests), `BOM_COUNT=0`, `0` over-ceiling files.
- [x] 4 dead `getUser()` hooks migrated to `usePermissions()`; `branchId` slot & `isSameMemberScope` added; `scopedAll(scope)` invalidation applied.
- [x] `ManagerMembersDirectorySectionBoundary`, `useConfirm()` on Freeze/Unfreeze/Suspend/Unsuspend, `PROFILE_TABS` `t(label)` i18n fix, clickable Submit on `AddPaymentModal`, `noValidate` on modals, `LocalFromMinorUnits` currency-exponent parity, `z-10` toolbar z-index, and `44×44px` table row actions applied.
- [x] 1:1 `contracts/host-stubs.d.ts` and `ManagerMembersDirectoryHarness.tsx` (with `ManagerConfirmProvider`) updated.
- [ ] Rule 11 split (`93` files `>25`), backend OpenAPI/RBAC, host `src/lib/api.ts` CSRF/401, and `freezeUntil` DTO confirmation remain open.
- [ ] Live browser/`next build`/Playwright/`axe-core` execution remains `DEFERRED_TO_HOST_RUNTIME`.

## 21. Standalone Run, Mock and Test Harness
The leaf includes `contracts/host-stubs.d.ts`, `tests/harness/ManagerMembersDirectoryHarness.tsx`, and `tests/harness/bootstrap.tsx`. The source overlay does not include a host package manifest, lockfile, TypeScript project config, or dependencies. Integrate the leaf into the host project and run its installed Vitest/TypeScript/build/browser commands; no standalone execution claim is made here.

## 22. Module Portability, Host Integration and Version History
The leaf owns code under standard category folders and has a canonical route/API config. Host stubs are declarations for isolated testing only and must not substitute for production host modules. RBG20+ carries out source moves in bounded, separately checkpointed batches. Live runtime verification remains `NOT_VERIFIED_HOST_RUNTIME`.

## Source-Derived Feature Inventory and User Flows

The following inventory and flow descriptions are retained from the source documentation. Legacy directory listings are excluded because the physical ownership structure is now the canonical leaf tree.

---

## Feature Inventory
| Feature | Route | What the User Can Do | Main API Calls | Status |
|---|---|---|---|---|
| fetchMembers | `/manager/members` | Uses the fetchMembers workflow with typed request/response handling. | `GET /manager/members` | ✅ Implemented |
| fetchMemberById | `/manager/members` | Uses the fetchMemberById workflow with typed request/response handling. | `GET /manager/members/:id` | ✅ Implemented |
| fetchMemberStats | `/manager/members` | Uses the fetchMemberStats workflow with typed request/response handling. | `GET /manager/members/stats` | ✅ Implemented |
| createMember | `/manager/members` | Uses the createMember workflow with typed request/response handling. | `POST /manager/members` | ✅ Implemented |
| updateMember | `/manager/members` | Uses the updateMember workflow with typed request/response handling. | `PATCH /manager/members/:id` | ✅ Implemented |
| deleteMember | `/manager/members` | Uses the deleteMember workflow with typed request/response handling. | `DELETE /manager/members/:id` | ✅ Implemented |
| membership renewal workflow (member update followed by payment recording) | `/manager/members` | Uses the membership renewal workflow (member update followed by payment recording) workflow with typed request/response handling. | `POST /manager/members/:id/renew` | ✅ Implemented |
| exportMembersReport | `/manager/members` | Uses the exportMembersReport workflow with typed request/response handling. | `GET /manager/members/export` | ✅ Implemented |
| fetchMemberTrainers | `/manager/members` | Uses the fetchMemberTrainers workflow with typed request/response handling. | `GET /manager/members/trainers` | ✅ Implemented |
| fetchMemberPlans | `/manager/members` | Uses the fetchMemberPlans workflow with typed request/response handling. | `GET /manager/members/plans` | ✅ Implemented |
| fetchMemberPayments | `/manager/members` | Uses the fetchMemberPayments workflow with typed request/response handling. | `GET /manager/members/:memberId/payments` | ✅ Implemented |
| createMemberPayment | `/manager/members` | Uses the createMemberPayment workflow with typed request/response handling. | `POST /manager/members/:memberId/payments` | ✅ Implemented |
| fetchMemberAttendance | `/manager/members` | Uses the fetchMemberAttendance workflow with typed request/response handling. | `GET /manager/members/:memberId/attendance` | ✅ Implemented |
| fetchMemberDietPlans | `/manager/members` | Uses the fetchMemberDietPlans workflow with typed request/response handling. | `GET /manager/members/diet-plans` | ✅ Implemented |
| assignDietPlan | `/manager/members` | Uses the assignDietPlan workflow with typed request/response handling. | `POST /manager/members/:memberId/diet-plans` | ✅ Implemented |
| fetchMemberWorkouts | `/manager/members` | Uses the fetchMemberWorkouts workflow with typed request/response handling. | `GET /manager/members/workouts` | ✅ Implemented |
| assignWorkout | `/manager/members` | Uses the assignWorkout workflow with typed request/response handling. | `POST /manager/members/:memberId/workouts` | ✅ Implemented |

## User Flows & Interactions
### Flow 1: Browse members
1. Search, status, gender, plan, expiry and sort state are represented in URL/UI state.
2. The debounced search and all filters become the server query parameters.
3. MSW applies those parameters to the member fixture and returns page/total.
4. The table renders the response and KPI filters can narrow the view through the same server-backed state.
### Flow 2: Create and manage member
1. Manager opens the RHF + Zod member form.
2. The validated payload is submitted through createMember/updateMember.
3. On success the authoritative Member response updates the member query cache and backend message is displayed.
4. Renewal/payment/assignment actions use their dedicated API operations and confirmation rules.


## Ownership and decomposition note
The current directory remains a large feature boundary. This checkpoint corrects its documented active hook/API flows; splitting the existing submodule into independent operational features requires a separately reviewed ownership and route migration plan and is not performed as a single-file repair.
