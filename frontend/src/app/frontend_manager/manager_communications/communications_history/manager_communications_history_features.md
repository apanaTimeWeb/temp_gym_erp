---
role: manager
domain_root: manager_communications
submodule: communications_history
route: /frontend_manager/manager_communications/communications_history
source_status: structurally-separated-source-host-runtime-not-verified
---

# Communication History — Autonomous Sub-Module

## 1. Module Purpose
Review sent campaigns, delivery status, channels, and history filters. The module owns its presentation, state, API/query boundary, schemas, types, mock contract, tests and documentation. It does not import from sibling business submodules.

Module root: `frontend_manager/manager_communications/communications_history/`.

## 2. Domain Lifecycle and User Flows
Read campaign history, filter by search and channel, paginate results, and view communication KPIs. The leaf owns read-side query state.

## 3. Route and Navigation Contract
- Autonomous route: `/frontend_manager/manager_communications/communications_history`.
- The submodule is a direct child of the `manager_communications` domain root.
- Any query-string state within this route remains owned by the local route/config and hooks.

## 4. API Architecture
The module-local `config/` and `api/` source preserve the endpoint literals from the supplied source. Backend behavior, permissions and aggregate contracts are not available in this role overlay and remain `NOT_VERIFIED`.

## 5. Schema and Types
Request/response schemas and TypeScript types are kept in local `schemas/` and `types/`. Changes to API payloads require authoritative contract evidence and regression tests.

## 6. Query Key Registry
Query keys live in `api/manager_communications_communications_history.query_keys.ts` (`all: ['manager_communications']` preserved for compatibility) and include verified `tenantId`, `branchId ?? 'all'`, and `userId ?? 'anon'` from `usePermissions()`. `placeholderData` is scope-guarded so stale tenant rows never leak across session switches.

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
Workflow-focused test files (11 files, 33 tests) live in `tests/` with isolated `tests/harness/ManagerCommunicationsHistoryHarness.tsx` (loads EN/HI locales & density provider) and module-local MSW server (`setupServer`).

## 18. Architecture Exceptions
- Host-referenced legacy filenames/exports are preserved to prevent cross-file breakage: `config/manager_communications_communications_history.url_config.ts` (`ManagerNavigationConfig.ts:26`), `locales/manager_communications_campaigns_{en,hi}.json` (`src/i18n/messages.ts:80`, `src/i18n/messages-hi.ts:75`), and `mocks/handlers/ManagerCommunicationsHistoryMockHandlers.ts` (`ManagerMocksHandlers.ts:27`, `ManagerMocksMswTestServer.ts:29`).
- Shared shell adapter `ManagerInfrastructureResponsiveTable` remains used to satisfy `ManagerCommunicationsHistoryPresentation.test.tsx`.

## 19. Known Contract Gaps
- Backend OpenAPI/controller source, RBAC authorization enforcement, and server-side pagination/filter contracts are not present in this workspace (`CONTRACT_MISSING` / `NOT_VERIFIED`).
- Host `src/lib/api.ts` lacks `X-CSRF-Token` injection and single-flight 401 refresh; `src/lib/usePermissions.ts` is fail-closed (`can() => false`).
- Live browser visual QA across 7 widths, 200% zoom, 2× text, axe-core, Playwright E2E, and `next build` bundle budgets remain `DEFERRED_TO_HOST_RUNTIME`.

## 20. Rule Compliance Checklist
- [x] Direct-child leaf route and route boundaries (`page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`) are present.
- [x] Read-only API ownership (`fetchCampaigns`, `fetchCommunicationKPIs` only; zero mutations).
- [x] Canonical category folders, doc trio, aligned `contracts/host-stubs.d.ts`, and isolated test harness are present.
- [x] Verified session-scoped TanStack Query v5 keys, KPI skeleton + isolated KPI error Retry, section `ErrorBoundary`, debounced URL search + Clear Filters, and Hindi Devanagari cleanup.
- [ ] Live backend contract, Playwright E2E, `next build`, and browser visual/axe checks: `DEFERRED_TO_HOST_RUNTIME`.

## 21. Standalone Run, Mock and Test Harness
Includes `contracts/host-stubs.d.ts`, `mocks/scenarios/ManagerCommunicationsHistoryMockScenarios.ts`, `mocks/handlers/ManagerCommunicationsHistoryMockHandlers.ts` (wildcard URL matcher & `StatusCodes`), and `tests/harness/bootstrap.tsx` / `ManagerCommunicationsHistoryHarness.tsx`.

## 22. Module Portability, Host Integration and Version History
Autonomously auditable direct-child read-only leaf under `manager_communications/`. Deep forensic audit & source hardening completed on `2026-12-22`: fixed dead `getUser()` cache scope, added `branchId` + scope-guarded `placeholderData`, added KPI loading skeleton + isolated KPI error Retry, added section `ErrorBoundary`, added cancellable 300ms search debounce + Clear Search + Clear Filters, removed decorative gradients, fixed sticky header z-index (`z-10/z-20`), cleaned Hindi HTML entities & English text, added `error.tsx` logger + `COPY_HISTORY_BACK_HOME`, aligned `host-stubs.d.ts` 1:1, cleaned `Formatters.ts`, and added EN/HI + KPI-isolation + Clear-Filters + safe-error regression tests.

## V28 API ownership boundary (RBG-35–RBG-50)

Read-only campaign history and communication KPI queries. Its API client exposes only `fetchCampaigns` and `fetchCommunicationKPIs`.
