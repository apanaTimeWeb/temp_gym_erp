---
role: manager
domain_root: manager_dashboard
submodule: business_settings
route: /frontend_manager/manager_dashboard/business_settings
compatibility_route: /frontend_manager/manager_dashboard
source_status: audited-source-fixed-runtime-deferred
---

# Manager Business Settings — Autonomous Leaf

## 1. Module Purpose
Manager Business Settings is the branch configuration workspace. Managers can update language/timezone preferences, gym profile details, operating hours, membership rules, and notification templates, and inspect a read-only SaaS subscription/quota placeholder panel. Settings are server data managed by TanStack Query v5 and form drafts are local RHF+Zod state.

Module root: `src/app/frontend_manager/manager_dashboard/business_settings/`

## 2. Domain Lifecycle and User Flows
The leaf owns the source-derived settings workflow. Existing view state and CRUD/user-flow behavior remain grounded in the original module's resolver, hooks, API client, schemas, and tests. Do not infer additional backend behavior from UI labels alone.

## 3. Route and Navigation Contract
- Autonomous leaf route: `/frontend_manager/manager_dashboard/business_settings`.
- Compatibility route: `/frontend_manager/manager_settings` remains live and renders the same leaf-owned main presentation to preserve the prior route destination.
- Canonical views: `region`, `gym_profile`, `operating_hours`, `membership_settings`, `notification_templates`, `subscription`.
- Existing view/tab aliases (`view`, `tab`) and query parameters are preserved; URL sync updates `?view=`.
- Keyboard tab navigation supports `ArrowLeft`, `ArrowRight`, `Home`, and `End` with roving `tabIndex`.
- Host navigation reference preserved: `MANAGER_BUSINESS_SETTINGS_ROUTES` imported by `ManagerNavigationHeaderNavigationConfig.ts`.

## 4. API Architecture
The route/API configuration is leaf-owned at `config/manager_business_settings.url_config.ts`. Endpoint literals found in the original module URL config: /api/v1/manager/settings. Existing values are preserved. The authoritative backend specification is not included, so backend runtime enforcement and contract compatibility remain `NOT_VERIFIED`.

## 5. Schema and Types
Source schema artifacts migrated into `schemas/`: manager_business_settings.schemas.ts. Types are leaf-owned in `types/`. Retain existing public shape and avoid inferring fields not present in code/fixtures.

## 6. Query Key Registry
Query keys live in `api/manager_business_settings.query_keys.ts` (`ManagerBusinessSettingsQueryKeys`), preserving root `all: ['manager_settings']` and scoping all reads/invalidations by `{ tenantId, branchId, userId }` via `usePermissions()` (`useBusinessSettingsTenantScope`).

## 7. Mutation Inventory
`ManagerBusinessSettingsApi.updateSettings(body, idempotencyKey)` sends `PATCH /api/v1/manager/settings` with UUIDv4 `Idempotency-Key`. `useManagerBusinessSettingsLogic` caches the key per draft signature: exact retries reuse the same UUIDv4 key, while modifying any draft field mints a fresh UUIDv4 key. No optimistic updates are used.

## 8. Permissions and Role Rules
Session identity is loaded asynchronously from `@/lib/usePermissions` (`GET /frontend_auth/auth/token`), replacing the dead `getUser()` stub. Backend authorization, role policy, tenant isolation, and server enforcement remain `CONTRACT_MISSING` / `NOT_VERIFIED`.

## 9. State Ownership
Server state is owned by TanStack Query v5 (`useManagerBusinessSettingsQuery`, `useManagerBusinessSettingsMutations`). Form draft state is owned by RHF v7 + Zod (`zodResolver`). Unsaved edits are guarded via module-local `useManagerBusinessSettingsUnsavedGuard` (`beforeunload` + same-origin link interception + `useConfirm()`). Tab panels are wrapped in `ManagerBusinessSettingsSectionBoundary`.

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
Test files: 12 (`ManagerBusinessSettingsBehavior.test.tsx`, `ManagerBusinessSettingsFieldLabels.test.ts`, `ManagerBusinessSettingsFormatters.test.ts`, `ManagerBusinessSettingsQueryKeys.test.ts`, `ManagerBusinessSettingsSchema.test.ts`, `ManagerBusinessSettingsUrlContract.test.ts`, `ManagerBusinessSettingsViewConstants.test.ts`, `useManagerBusinessSettingsForm.test.ts`, `useManagerBusinessSettingsLogic.test.ts`, `useManagerBusinessSettingsMutations.test.ts`, `useManagerBusinessSettingsQuery.test.ts`, plus scenario catalog test). Host refs preserved: `MOCK_MANAGER_BUSINESS_SETTINGS` (`src/lib/managerMockHandlers.ts`), `managerSettingsHandlers` (`ManagerMocksHandlers.ts`), `resetManagerBusinessSettingsMockState` (`ManagerMocksMswTestServer.ts`).

## 18. Architecture Exceptions
The domain root `manager_dashboard/page.tsx` remains thin. Legacy PascalCase filenames (`ManagerBusinessSettingsFormatters.ts`, etc.) and `manager_infrastructure` imports remain only where needed for compatibility.

## 19. Known Contract Gaps
- `CONTRACT_MISSING`: Backend OpenAPI/DTO/RBAC specification is absent from this workspace.
- `CONTRACT_MISSING`: Subscription/SaaS tier, billing cycle, and `99.9% Uptime Guarantee` SLA figures in `ManagerBusinessSettingsSubscriptionPanel.tsx` are static read-only placeholders until a backend entitlement endpoint is supplied; a localized warning notice (`TEXT_SUBSCRIPTION_STATIC_NOTICE`) is rendered in-panel.
- Host gap (out of module scope): `src/lib/api.ts` lacks `X-CSRF-Token` injection and single-flight 401 refresh.
- Runtime checks (`next build`, live backend, browser, Playwright E2E, `axe-core`, 200% zoom) are `DEFERRED_TO_HOST_RUNTIME`.

## 20. Rule Compliance Checklist
- [x] Direct-child Tier4 leaf route exists.
- [x] Business source, tests, mocks and locales are owned by the leaf.
- [x] Canonical folders are used; module-owned filenames receive the leaf prefix.
- [x] URL/API config is leaf-local and keeps existing URL values.
- [x] Documentation trio, host contract stub and isolated test harness exist.
- [ ] All five qualification gates and workflow splitting are approved only after the post-migration physical audit.
- [ ] Host test/typecheck/build/browser and accessibility execution remain `NOT_VERIFIED`.

## 21. Standalone Run, Mock and Test Harness
The leaf includes `contracts/host-stubs.d.ts`, `tests/harness/ManagerBusinessSettingsHarness.tsx`, and `tests/harness/bootstrap.tsx`. The source overlay does not include a host package manifest, lockfile, TypeScript project config, or dependencies. Integrate the leaf into the host project and run its installed Vitest/TypeScript/build/browser commands; no standalone execution claim is made here.

## 22. Module Portability, Host Integration and Version History
The leaf owns code under standard category folders and has a canonical route/API config. Host stubs are declarations for isolated testing only and must not substitute for production host modules. RBG20+ carries out source moves in bounded, separately checkpointed batches. Live runtime verification remains `NOT_VERIFIED_HOST_RUNTIME`.

## Source-Derived Feature Inventory and User Flows

The following inventory and flow descriptions are retained from the source documentation. Legacy directory listings are excluded because the physical ownership structure is now the canonical leaf tree.

---

## Feature Inventory
| Feature | Route | What the User Can Do | Main API Calls | Status |
|---|---|---|---|---|
| fetchSettings | `/manager/settings` | Uses the fetchSettings workflow with typed request/response handling. | `GET /manager/settings` | ✅ Implemented |
| updateSettings | `/manager/settings` | Uses the updateSettings workflow with typed request/response handling. | `PATCH /manager/settings` | ✅ Implemented |

## User Flows & Interactions
### Flow 1: Update settings
1. Manager loads the complete ManagerAllSettings response.
2. The active settings tab edits only the relevant form fields.
3. RHF + Zod validates the draft and protects against unsaved changes.
4. updateSettings() submits the partial settings payload and the authoritative response becomes the rendered state.
