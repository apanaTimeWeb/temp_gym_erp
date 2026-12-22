---
role: manager
domain_root: manager_communications
submodule: communications_churn_recovery
route: /frontend_manager/manager_communications/communications_churn_recovery
source_status: structurally-separated-source-host-runtime-not-verified
---

# Churn Recovery — Autonomous Sub-Module

## 1. Module Purpose
Identify churn-risk members and manage win-back outreach. The module owns its presentation, state, API/query boundary, schemas, types, mock contract, tests and documentation. It does not import from sibling business submodules.

Module root: `frontend_manager/manager_communications/communications_churn_recovery/`.

## 2. Domain Lifecycle and User Flows
Read churn-recovery KPIs and affected members; author win-back messages; retain the existing template tier, mutation and confirmation behavior.

## 3. Route and Navigation Contract
- Autonomous route: `/frontend_manager/manager_communications/communications_churn_recovery`.
- The submodule is a direct child of the `manager_communications` domain root.
- Any query-string state within this route remains owned by the local route/config and hooks.

## 4. API Architecture
The module-local `config/` and `api/` source preserve the endpoint literals from the supplied source. Backend behavior, permissions and aggregate contracts are not available in this role overlay and remain `NOT_VERIFIED`.

## 5. Schema and Types
Request/response schemas and TypeScript types are kept in local `schemas/` and `types/`. Changes to API payloads require authoritative contract evidence and regression tests.

## 6. Query Key Registry
Query keys live in `api/manager_communications_communications_churn_recovery.query_keys.ts` and include verified `tenantId`, `branchId ?? 'all'`, and `userId ?? 'anon'` from `usePermissions()`. `placeholderData` is strictly scope-guarded so stale tenant rows never leak across session switches.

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
Workflow-focused test files (11 files, 26 tests) live in `tests/` with isolated `tests/harness/ManagerCommunicationsChurnRecoveryHarness.tsx` (loads EN/HI locales, `ManagerConfirmProvider`, density provider) and module-local MSW server (`setupServer`). Host Vitest execution passed (`11/11 files, 26/26 tests`).

## 18. Architecture Exceptions
- Host-referenced legacy filenames/exports are preserved to prevent cross-file breakage: `config/manager_communications_communications_churn_recovery.url_config.ts` (`ManagerNavigationConfig.ts:28`), `locales/manager_communications_campaigns_{en,hi}.json` (`src/i18n/messages.ts:78`, `src/i18n/messages-hi.ts:73`), and `mocks/handlers/ManagerCommunicationsChurnRecoveryMockHandlers.ts` (`ManagerMocksHandlers.ts:26`, `ManagerMocksMswTestServer.ts:27`).
- Shared shell UI adapters `ManagerInfrastructureResponsiveTable`, `ManagerInfrastructureTableRowActionMenu`, and `useManagerInfrastructureDialogFocusTrap` remain imported from `manager_infrastructure` (test-contract & shell density preservation).
- Pre-split legacy symbols in `schemas/`, `types/`, `constants/`, `mocks/fixtures/`, and unused Zustand fields remain intact under zero-eviction policy pending coordinated cleanup.
- Stray repo-root `manager_communications_communications_churn_recovery.url_config.ts` exists outside this submodule (read-only note).

## 19. Known Contract Gaps
- Backend OpenAPI/controller source, RBAC authorization enforcement, and server-side pagination/filter contracts are not present in this workspace (`CONTRACT_MISSING` / `NOT_VERIFIED`).
- Host `src/lib/api.ts` lacks `X-CSRF-Token` injection and single-flight 401 refresh; `src/lib/usePermissions.ts` is fail-closed (`can() => false`), so action gating must not hide existing features until verified server grants exist.
- Live browser visual QA across 7 widths, 200% zoom, 2× text, axe-core, Playwright E2E, and `next build` bundle budgets remain `DEFERRED_TO_HOST_RUNTIME`.

## 20. Rule Compliance Checklist
- [x] Direct-child leaf route and route boundaries (`page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`) are present.
- [x] Source files are local to this sibling; zero sibling business imports.
- [x] Canonical category folders, doc trio, aligned `contracts/host-stubs.d.ts`, and isolated test harness are present.
- [x] RHF v7 + Zod composer validation with clickable Submit, `aria-invalid`, scroll/focus to first invalid field, DTO `maxLength`, and unsaved-changes guard.
- [x] Verified session-scoped TanStack Query v5 keys, partial KPI/table failure isolation, section `ErrorBoundary`, filtered-empty vs true-empty with Clear Filters, and debounced search cancellation fix.
- [x] Host ESLint, i18n merge (`143` sources, `0` collisions), and Vitest (`11/11` files, `26/26` tests) verified.
- [ ] Live backend contract, Playwright E2E, `next build`, and browser visual/axe checks: `DEFERRED_TO_HOST_RUNTIME`.

## 21. Standalone Run, Mock and Test Harness
The leaf includes `contracts/host-stubs.d.ts`, `mocks/scenarios/ManagerCommunicationsChurnRecoveryMockScenarios.ts` (scenario factories), `mocks/handlers/ManagerCommunicationsChurnRecoveryMockHandlers.ts` (wildcard URL matcher, `Idempotency-Key` & Zod payload validation), and `tests/harness/bootstrap.tsx` / `ManagerCommunicationsChurnRecoveryHarness.tsx`.

## 22. Module Portability, Host Integration and Version History
Autonomously auditable direct-child leaf under `manager_communications/`. Deep forensic audit & source hardening completed on `2026-12-22`: fixed dead `getUser()` cache scope, isolated KPI/table failures, added section `ErrorBoundary`, upgraded composer to RHF v7 + Zod, fixed stale search debounce snap-back on Clear Filters, removed gradients, fixed sticky header z-index & backdrop z-index, cleaned HTML entities and English strings from Hindi locale, aligned `host-stubs.d.ts` 1:1 with host `src/lib/*`, split oversized files under line ceilings, and added EN/HI + validation + partial-error + idempotency regression tests.

## V28 API ownership boundary (RBG-35–RBG-50)

Owns churned-member reads, churn KPI reads, and the win-back send action. The win-back handler returns its campaign result without mutating the history leaf’s campaign store.
