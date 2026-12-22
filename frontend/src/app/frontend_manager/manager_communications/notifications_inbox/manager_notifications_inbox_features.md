---
role: manager
domain_root: manager_notifications
submodule: notifications_inbox
route: /frontend_manager/manager_communications/notifications_inbox
compatibility_route: /frontend_manager/manager_communications
source_status: migrated-source-host-runtime-not-verified
---

# Manager Notifications — Autonomous Leaf

## 1. Module Purpose
Manager Notifications is the branch notification inbox. Managers can review unread/high-priority notifications, filter/search the inbox, mark individual or all notifications as read, and delete notifications. Notification records and KPI counts are API data owned by this module. The module must keep global transport/auth handling separate from its business errors.

Module root: `frontend_manager/manager_notifications/`

## 2. Domain Lifecycle and User Flows
The leaf owns the source-derived notifications workflow. Existing view state and CRUD/user-flow behavior remain grounded in the original module's resolver, hooks, API client, schemas, and tests. Do not infer additional backend behavior from UI labels alone.

## 3. Route and Navigation Contract
- Autonomous leaf route: `/frontend_manager/manager_communications/notifications_inbox`.
- Compatibility route: `/frontend_manager/manager_notifications` remains live and renders the same leaf-owned main presentation to preserve the prior route destination.
- Canonical views identified in the source route matrix: default (current root screen).
- Existing view/tab aliases and query parameters must be preserved; the current URL resolver and source tests remain the authority.

## 4. API Architecture
The route/API configuration is leaf-owned at `config/manager_notifications_inbox.url_config.ts`. Endpoint literals found in the original module URL config: /api/v1/manager/notifications; /api/v1/manager/notifications/kpis; /api/v1/manager/notifications/read-all. Existing values are preserved. The authoritative backend specification is not included, so backend runtime enforcement and contract compatibility remain `NOT_VERIFIED`.

## 5. Schema and Types
Source schema artifacts migrated into `schemas/`: manager_notifications_inbox.schemas.ts. Types are leaf-owned in `types/`. Retain existing public shape and avoid inferring fields not present in code/fixtures.

## 6. Query Key Registry
Query keys live in `api/manager_notifications_inbox.query_keys.ts` (`all: ['manager_notifications']` preserved for compatibility) and include verified `tenantId`, `branchId ?? 'all'`, and `userId ?? 'anon'` from `usePermissions()`. `placeholderData` is scope-guarded so stale tenant rows never leak across session switches.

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
Workflow-focused test files (10 files, 33 tests) live in `tests/` with isolated `tests/harness/ManagerNotificationsInboxHarness.tsx` (EN/HI locales & `ManagerConfirmProvider`) and module-local MSW server (`setupServer`).

## 18. Architecture Exceptions
- Host-referenced paths/exports are preserved: `config/manager_notifications_inbox.url_config.ts` (`ManagerNavigationHeaderNavigationConfig.ts:1`), `locales/manager_notifications_inbox_{en,hi}.json` (`src/i18n/messages.ts:82`, `messages-hi.ts:77`), `mocks/fixtures/ManagerNotificationsInboxMockData.ts` (`src/lib/managerMockHandlers.ts:12`), and `mocks/handlers/ManagerNotificationsInboxMockHandlers.ts` (`ManagerMocksHandlers.ts:12`, `ManagerMocksMswTestServer.ts:14`).

## 19. Known Contract Gaps
- Backend OpenAPI/controller source, RBAC authorization enforcement, and server-side pagination/filter contracts are not present in this workspace (`CONTRACT_MISSING` / `NOT_VERIFIED`).
- Host `src/lib/api.ts` lacks `X-CSRF-Token` injection and single-flight 401 refresh; `src/lib/usePermissions.ts` is fail-closed (`can() => false`).
- Live browser visual QA across 7 widths, 200% zoom, 2× text, axe-core, Playwright E2E, and `next build` bundle budgets remain `DEFERRED_TO_HOST_RUNTIME`.

## 20. Rule Compliance Checklist
- [x] Direct-child Tier4 leaf route and route boundaries (`page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`) exist.
- [x] Business source, tests, mocks, and locales are leaf-owned with zero sibling business imports.
- [x] Canonical folders, doc trio, aligned `contracts/host-stubs.d.ts`, and isolated test harness exist.
- [x] Verified session-scoped TanStack Query v5 keys, isolated KPI/list retries, section `ErrorBoundary`, UUIDv4 idempotency reuse + double-submit guard, filtered-empty Clear Filters, and Hindi typo fix.
- [ ] Live backend contract, Playwright E2E, `next build`, and browser visual/axe checks: `DEFERRED_TO_HOST_RUNTIME`.

## 21. Standalone Run, Mock and Test Harness
Includes `contracts/host-stubs.d.ts`, `mocks/handlers/ManagerNotificationsInboxMockHandlers.ts` (wildcard URL matcher, `Idempotency-Key` check & `StatusCodes`), and `tests/harness/{ManagerNotificationsInboxHarness.tsx,bootstrap.tsx}`.

## 22. Module Portability, Host Integration and Version History
Autonomously auditable leaf under `manager_communications/notifications_inbox/`. Deep forensic audit & source hardening completed on `2026-12-22`: fixed dead `getUser()` cache scope, added `branchId` + scope-guarded `placeholderData`, scoped mutation invalidations + localized toast fallbacks + double-submit guards, added section `ErrorBoundary`, added Clear Search + filtered-empty Clear Filters, fixed Hindi typo (`पठी` → `पढ़ी`), removed decorative gradient, aligned `host-stubs.d.ts` 1:1 with host `src/lib/*` + `ManagerConfirmProvider`, cleaned `Formatters.ts`, and added EN/HI + Clear-Filters + safe-error regression tests.

## Source-Derived Feature Inventory and User Flows

The following inventory and flow descriptions are retained from the source documentation. Legacy directory listings are excluded because the physical ownership structure is now the canonical leaf tree.

---

## Feature Inventory
| Feature | Route | What the User Can Do | Main API Calls | Status |
|---|---|---|---|---|
| fetchManagerNotificationsInbox | `/manager/notifications` | Uses the fetchManagerNotificationsInbox workflow with typed request/response handling. | `GET /manager/notifications` | ✅ Implemented |
| fetchNotificationKPIs | `/manager/notifications` | Uses the fetchNotificationKPIs workflow with typed request/response handling. | `GET /manager/notifications/kpis` | ✅ Implemented |
| markNotificationRead | `/manager/notifications` | Uses the markNotificationRead workflow with typed request/response handling. | `PATCH /manager/notifications/:id/read` | ✅ Implemented |
| markAllNotificationsRead | `/manager/notifications` | Uses the markAllNotificationsRead workflow with typed request/response handling. | `PATCH /manager/notifications/read-all` | ✅ Implemented |
| deleteNotification | `/manager/notifications` | Uses the deleteNotification workflow with typed request/response handling. | `DELETE /manager/notifications/:id` | ✅ Implemented |

## User Flows & Interactions
### Flow 1: Process notifications
1. The inbox loads notifications and KPI counts from the module API.
2. The manager searches/filters the list using server parameters where supported.
3. Mark-read or delete actions call the corresponding mutation.
4. The response message is surfaced and the relevant notification/KPI queries are reconciled.
