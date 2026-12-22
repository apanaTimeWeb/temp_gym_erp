---
role: manager
domain_root: manager_communications
submodule: communications_automations
route: /frontend_manager/manager_communications/communications_automations
source_status: structurally-separated-source-host-runtime-not-verified
---

# Communication Automations — Autonomous Sub-Module

## 1. Module Purpose
Inspect and update the manager's communication automation rules. The module owns its presentation, state, API/query boundary, schemas, types, mock contract, tests and documentation. It does not import from sibling business submodules.

Module root: `frontend_manager/manager_communications/communications_automations/`.

## 2. Domain Lifecycle and User Flows
Load automation rules and update supported automation state with mutation feedback and cache invalidation.

## 3. Route and Navigation Contract
- Autonomous route: `/frontend_manager/manager_communications/communications_automations`.
- The submodule is a direct child of the `manager_communications` domain root.
- Any query-string state within this route remains owned by the local route/config and hooks.

## 4. API Architecture
The module-local `config/` and `api/` source preserve the endpoint literals from the supplied source. Backend behavior, permissions and aggregate contracts are not available in this role overlay and remain `NOT_VERIFIED`.

## 5. Schema and Types
Request/response schemas and TypeScript types are kept in local `schemas/` and `types/`. Changes to API payloads require authoritative contract evidence and regression tests.

## 6. Query Key Registry
Module-owned tenant/branch/user-scoped query key factory lives in `api/manager_communications_communications_automations.query_keys.ts`. Scope derives from async verified session identity via `usePermissions()` (`@/lib/usePermissions`), never synchronous `null` `getUser()`.

## 7. Mutation Inventory
- `updateAutomation`: `PATCH /api/v1/manager/communications/automations/:id` — pure RFC UUIDv4 `Idempotency-Key` generated once per confirmed `(id, payload)` intent and reused on retry. Invalidates `scopedAll(scope)` and surfaces deduplicated `sonner` toast feedback.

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
8 Vitest test files under `tests/`: `ManagerCommunicationsAutomationsApiOwnership.test.ts`, `ManagerCommunicationsAutomationsBehavior.test.tsx`, `ManagerCommunicationsAutomationsEmptyState.test.tsx`, `ManagerCommunicationsAutomationsMainRouteContract.test.ts`, `ManagerCommunicationsAutomationsMockOwnership.test.ts`, `ManagerCommunicationsAutomationsMockScenarios.test.ts`, `useManagerCommunicationsAutomationsMutations.test.ts`, `useManagerCommunicationsAutomationsQueries.test.ts`.
`Behavior.test.tsx` runs against a local `setupServer` MSW instance + `ManagerCommunicationsCampaignsHarness` (zero `manager_infrastructure` imports) covering EN & HI rendering, skeleton loading, empty state, error + Retry recovery, UUIDv4 `Idempotency-Key` on toggle, inline validation & focus-first-invalid, and save/close. `playwright_E2E/frontend_manager_e2e/` is not present (`DEFERRED_TO_HOST_RUNTIME`).

## 18. Architecture Exceptions
- External host files reference existing double-prefixed/legacy filenames (`config/manager_communications_communications_automations.url_config.ts` from `ManagerNavigationConfig.ts`, `locales/manager_communications_campaigns_en.json` from `src/i18n/messages.ts`, and `mocks/fixtures/ManagerCommunicationsAutomationsMockData.ts` from `src/lib/managerMockHandlers.ts`). Those paths/exports are preserved to prevent host breakage; renaming requires an authorized host-wide pass.
- `state/useManagerCommunicationsAutomationsStore.ts` retains legacy unused sibling fields for backward compatibility; all automations server state stays in TanStack Query.

## 19. Known Contract Gaps
- Backend OpenAPI spec, controller RBAC enforcement, DTO limits, and live WhatsApp dispatch behavior are not in this workspace (`CONTRACT_MISSING` / `BACKEND_ENFORCEMENT_REQUIRED_NOT_VERIFIABLE_FROM_FRONTEND`).
- Browser visual/axe/200%-zoom/Playwright runtime execution is deferred (`DEFERRED_TO_HOST_RUNTIME`).

## 20. Rule Compliance Checklist
- [x] Direct-child leaf route and route boundaries present (20 exec files — inside Goldilocks 5–20 target).
- [x] Zero `manager_infrastructure` or sibling business imports remain.
- [x] `usePermissions()` async verified session scope + scoped invalidation + pure UUIDv4 `Idempotency-Key` retry reuse.
- [x] Inline validation (`HH:mm` + non-empty template + `maxLength={2000}` + `aria-invalid` + first-invalid focus) + unsaved-changes guard (`useManagerCommunicationsAutomationsUnsavedGuard`).
- [x] Layout-matching loading skeleton, `error.tsx` structured logger, zero `bg-gradient-r`, `border-border-input`, `motion-reduce:hidden` spinner.
- [x] `hi.json` automations keys fully translated into clean Hindi with zero HTML entities.
- [ ] Host-referenced double-prefixed filenames & legacy `campaigns` namespace rename deferred to explicit host scope.
- [ ] Backend contract/RBAC + browser/Playwright/axe execution (`DEFERRED_TO_HOST_RUNTIME`).

## 21. Standalone Run, Mock and Test Harness
- Route: `/frontend_manager/manager_communications/communications_automations`
- Tests: `npx vitest run src/app/frontend_manager/manager_communications/communications_automations`
- Typecheck: `npm run typecheck`
- Lint: `npx eslint src/app/frontend_manager/manager_communications/communications_automations`
- Locale merge: `npm run i18n:merge`
- Harness: `tests/harness/ManagerCommunicationsAutomationsHarness.tsx` (supports `locale="en" | "hi"`) and `mocks/scenarios/ManagerCommunicationsAutomationsMockScenarios.ts`.

## 22. Module Portability, Host Integration and Version History
This autonomous leaf is intended to be independently auditable and removable without sibling import breakage. The received ZIP is a role overlay; host integration and backend verification remain outstanding.

## V28 API ownership boundary (RBG-35–RBG-50)

Automation list and update only. `fetchAutomations` and `updateAutomation` are the only API client methods in this leaf. Campaign send/history and churn recovery are separate autonomous capabilities.
