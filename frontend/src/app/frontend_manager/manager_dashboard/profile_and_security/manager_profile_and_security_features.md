---
role: manager
domain_root: manager_dashboard
submodule: profile_and_security
route: /frontend_manager/manager_dashboard/profile_and_security
compatibility_route: /frontend_manager/manager_dashboard
source_status: audited-source-fixed-runtime-deferred
---

# Manager Profile — Autonomous Leaf

## 1. Module Purpose
Manager Profile is the authenticated manager’s own profile and credentials workspace. It lets the manager view/update profile details and change the account password. This module is not a general staff administration surface. Profile and password data are server state handled only through the module API and approved authentication infrastructure.

Module root: `frontend_manager/manager_dashboard/profile_and_security/`

## 2. Domain Lifecycle and User Flows
The leaf owns the source-derived profile workflow. Existing view state and CRUD/user-flow behavior remain grounded in the original module's resolver, hooks, API client, schemas, and tests. Do not infer additional backend behavior from UI labels alone.

## 3. Route and Navigation Contract
- Autonomous leaf route: `/frontend_manager/manager_dashboard/profile_and_security`.
- Compatibility route: `/frontend_manager/manager_dashboard` remains live and renders the leaf-owned main presentation to preserve the prior route destination.
- Canonical views identified in the source route matrix: personal, security.
- Existing view/tab aliases and query parameters must be preserved; the current URL resolver and source tests remain the authority.

## 4. API Architecture
The route/API configuration is leaf-owned at `config/manager_profile_and_security.url_config.ts`. The canonical leaf path is `/frontend_manager/manager_dashboard/profile_and_security`; the compatibility path is `/frontend_manager/manager_dashboard`. Endpoint literals found in the original module URL config: /api/v1/manager/profile; /api/v1/manager/profile/password. Existing values are preserved. The authoritative backend specification is not included, so backend runtime enforcement and contract compatibility remain `NOT_VERIFIED`.

## 5. Schema and Types
Source schema artifacts migrated into `schemas/`: manager_profile_and_security_form_forms.schemas.ts, manager_profile_and_security.schemas.ts. Types are leaf-owned in `types/`. Retain existing public shape and avoid inferring fields not present in code/fixtures.

## 6. Query Key Registry
Query keys live in `api/manager_profile_and_security.query_keys.ts` (`ManagerProfileAndSecurityQueryKeys`), preserving root `all: ['manager_profile']` and scoping all reads/invalidations by `{ tenantId, branchId, userId }` via `usePermissions()` (`useProfileAndSecurityTenantScope`).

## 7. Mutation Inventory
- `updateProfile(body, idempotencyKey)` (`PATCH /api/v1/manager/profile`)
- `updatePassword(body, idempotencyKey)` (`PATCH /api/v1/manager/profile/password`)
Both use signature-scoped UUIDv4 `Idempotency-Key` intent refs: exact retries reuse the same key, while modified payloads mint a fresh UUIDv4 key. No optimistic updates are used.

## 8. Permissions and Role Rules
Session identity comes asynchronously from `@/lib/usePermissions` (replacing dead `getUser()`). Backend authorization, tenant isolation, and live 401/403 enforcement remain `CONTRACT_MISSING` / `NOT_VERIFIED`.

## 9. State Ownership
Server state is owned by TanStack Query v5. Form drafts are owned by RHF v7 + Zod (`zodResolver`) with localized validation keys, DTO `maxLength` bounds, commit-safe `requestAnimationFrame` focus on invalid submit, and module-local `useManagerProfileAndSecurityUnsavedGuard`. Tab panels are wrapped in `ManagerProfileAndSecuritySectionBoundary`.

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
Source tests migrated: 9. Current test files include: ManagerProfileAndSecurityBehavior.test.tsx, ManagerProfileAndSecurityFormatters.test.ts, ManagerProfileAndSecurityQueryKeys.test.ts, ManagerProfileAndSecurityUrlContract.test.ts, ManagerProfileAndSecurityViewConstants.test.ts, useManagerProfileAndSecurityForms.test.ts, useManagerProfileAndSecurityLogic.test.ts, useManagerProfileAndSecurityMutations.test.ts, useManagerProfileAndSecurityQueries.test.ts. New source scenario-catalog coverage checks the required mock state catalog. Host Vitest execution is `NOT_VERIFIED`.

## 18. Architecture Exceptions
The root compatibility page remains a thin route adapter because the source route matrix requires the historical root destination to remain operational. Multi-workflow split review is tracked separately for roots with multiple independent entity/API lifecycles; this initial leaf relocation is not a five-gate approval for those cases.

## 19. Known Contract Gaps
- `CONTRACT_MISSING`: Backend OpenAPI/DTO/RBAC specification and tenant-isolation proof are absent from this workspace.
- Host gap (out of module scope): `src/lib/api.ts` lacks `X-CSRF-Token` injection and single-flight 401 refresh.
- `DEFERRED_TO_HOST_RUNTIME`: Live backend, `next build`, browser 7-width / 200% zoom, live `axe-core`, Playwright E2E, and CWV budgets.
- Host refs preserved: `MOCK_PROFILE` (`src/lib/managerMockHandlers.ts:29`), `managerProfileHandlers` (`ManagerMocksHandlers.ts:14`), `resetManagerProfileAndSecurityMockState` (`ManagerMocksMswTestServer.ts:16`), `MANAGER_PROFILE_AND_SECURITY_ROUTES` (`ManagerNavigationHeaderNavigationConfig.ts:3`).

## 20. Rule Compliance Checklist
- [x] Direct-child Tier4 leaf route exists.
- [x] Business source, tests, mocks and locales are owned by the leaf.
- [x] Canonical folders are used; module-owned filenames receive the leaf prefix.
- [x] URL/API config is leaf-local and keeps existing URL values.
- [x] Documentation trio, host contract stub and isolated test harness exist.
- [ ] All five qualification gates and workflow splitting are approved only after the post-migration physical audit.
- [ ] Host test/typecheck/build/browser and accessibility execution remain `NOT_VERIFIED`.

## 21. Standalone Run, Mock and Test Harness
The leaf includes `contracts/host-stubs.d.ts`, `tests/harness/ManagerProfileAndSecurityHarness.tsx`, and `tests/harness/bootstrap.tsx`. The source overlay does not include a host package manifest, lockfile, TypeScript project config, or dependencies. Integrate the leaf into the host project and run its installed Vitest/TypeScript/build/browser commands; no standalone execution claim is made here.

## 22. Module Portability, Host Integration and Version History
The leaf owns code under standard category folders and has a canonical route/API config. Host stubs are declarations for isolated testing only and must not substitute for production host modules. RBG20+ carries out source moves in bounded, separately checkpointed batches. Live runtime verification remains `NOT_VERIFIED_HOST_RUNTIME`.

## Source-Derived Feature Inventory and User Flows

The following inventory and flow descriptions are retained from the source documentation. Legacy directory listings are excluded because the physical ownership structure is now the canonical leaf tree.

---

## Feature Inventory
| Feature | Route | What the User Can Do | Main API Calls | Status |
|---|---|---|---|---|
| fetchProfile | `/manager/profile` | Uses the fetchProfile workflow with typed request/response handling. | `GET /manager/profile` | ✅ Implemented |
| updateProfile | `/manager/profile` | Uses the updateProfile workflow with typed request/response handling. | `PATCH /manager/profile` | ✅ Implemented |
| updatePassword | `/manager/profile` | Uses the updatePassword workflow with typed request/response handling. | `PATCH /manager/profile/password` | ✅ Implemented |

## User Flows & Interactions
### Flow 1: Update profile
1. Manager loads the profile record from the module API.
2. RHF + Zod validates editable profile fields.
3. updateProfile() submits changes and the authoritative response updates the view.
### Flow 2: Change password
1. Manager enters the current/new password fields and uses the visibility toggles.
2. The password form validates locally with Zod while the backend remains authoritative.
3. updatePassword() submits through the secure API boundary; raw errors/secrets are never rendered.
