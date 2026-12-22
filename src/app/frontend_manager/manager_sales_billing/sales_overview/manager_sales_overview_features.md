---
role: manager
domain_root: manager_sales
submodule: sales_overview
route: /frontend_manager/manager_sales_billing/sales_overview
compatibility_route: /frontend_manager/manager_sales_billing
source_status: migrated-source-host-runtime-not-verified
---

# Manager Sales — Autonomous Leaf

## 1. Module Purpose
Manager Sales is the membership-sales and collections reporting workspace. Managers can inspect sales overview revenue trends, membership reports, pending payments, and all memberships, with server-side search/date/page controls where applicable. The four screen-level views use validated canonical `?view=` identifiers; existing `?tab=` bookmarks remain supported as a compatibility alias. Sales records are server data owned by this module. Financial values must use centralized formatters and critical collection actions must be guarded.

Module root: `frontend_manager/manager_sales/`

## 2. Domain Lifecycle and User Flows
The leaf owns the source-derived sales workflow. Existing view state and CRUD/user-flow behavior remain grounded in the original module's resolver, hooks, API client, schemas, and tests. Do not infer additional backend behavior from UI labels alone.

## 3. Route and Navigation Contract
- Autonomous leaf route: `/frontend_manager/manager_sales_billing/sales_overview`.
- Compatibility route: `/frontend_manager/manager_sales` remains live and renders the same leaf-owned main presentation to preserve the prior route destination.
- Canonical views identified in the source route matrix: overview, membership-report, pending-payments, all-memberships.
- Existing view/tab aliases and query parameters must be preserved; the current URL resolver and source tests remain the authority.

## 4. API Architecture
The route/API configuration is leaf-owned at `config/manager_sales_overview.url_config.ts`. Endpoint literals found in the original module URL config: /api/v1/manager/sales; /api/v1/manager/sales/all-memberships; /api/v1/manager/sales/membership-report; /api/v1/manager/sales/overview; /api/v1/manager/sales/pending-payments. Existing values are preserved. The authoritative backend specification is not included, so backend runtime enforcement and contract compatibility remain `NOT_VERIFIED`.

## 5. Schema and Types
Source schema artifacts migrated into `schemas/`: manager_sales_overview.schemas.ts. Types are leaf-owned in `types/`. Retain existing public shape and avoid inferring fields not present in code/fixtures.

## 6. Query Key Registry
All query-key factories are leaf-owned in `api/manager_sales_overview.query_keys.ts` (`MANAGER_SALES_OVERVIEW_QUERY_KEYS` / `ManagerSalesOverviewQueryKeys`). Keys include `tenantId ?? 'anon'`, `branchId ?? 'all'`, and `userId ?? 'anon'`, plus `isSameSalesScope` to guard `placeholderData` across scope switches.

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
Source tests migrated: 11. Current test files include: ManagerSalesOverviewBehavior.test.tsx, ManagerSalesOverviewDateFilterConstants.test.ts, ManagerSalesOverviewFormatters.test.ts, ManagerSalesOverviewMembershipFilterUrl.test.ts, ManagerSalesOverviewMoneySchema.test.ts, ManagerSalesOverviewQueryKeys.test.ts, ManagerSalesOverviewSharedConstants.test.ts, ManagerSalesOverviewUrlContract.test.ts, useManagerSalesOverviewLogic.test.ts, useManagerSalesOverviewQueries.test.ts, useManagerSalesOverviewUiStore.test.ts. New source scenario-catalog coverage checks the required mock state catalog. Host Vitest execution is `NOT_VERIFIED`.

## 18. Architecture Exceptions
The root compatibility page remains a thin route adapter because the source route matrix requires the historical root destination to remain operational. Multi-workflow split review is tracked separately for roots with multiple independent entity/API lifecycles; this initial leaf relocation is not a five-gate approval for those cases.

## 19. Known Contract Gaps
- **Rule 11 Module Size:** `COUNTED_BUSINESS_FILES=49` (`>25`) inside `manager_sales_billing/sales_overview` (split review pending across the 4 tabbed reporting views).
- **Client CSV Export Note:** `ManagerSalesOverviewToolbar.tsx` keeps an existing synchronous CSV export (aggregate totals only for Pending Payments / All Memberships; summary rows for Overview / Membership Report). Preserved under Gate 1 (Anti-Destruction).
- **Pending Payments Pagination Caveat:** `pendingTotal` holds the monetary sum (`total` amount), while pagination currently slices client-side via `pendingPayments.length`. Verify server pagination contract before altering backend payload shape.
- **Residual Shared Infrastructure Imports:** `ManagerInfrastructureResponsiveTable` (asserted by 2 presentation tests), `ManagerInfrastructureMockApiUrl`, `ManagerInfrastructureDataDensityProvider`, and `managerMswServer` remain until host extraction.
- **Host Transport Gap (Read-Only):** `src/lib/api.ts` lacks `X-CSRF-Token` header and single-flight 401 refresh; `src/lib/usePermissions.ts` fails closed without `branchId` (normalized to `'all'`).
- **Backend & Runtime:** Live backend OpenAPI/RBAC/tenant isolation specs, `next build`, Playwright E2E, `axe-core`, and 7-width/200%-zoom visual verification remain `NOT_VERIFIED` / `DEFERRED_TO_HOST_RUNTIME`.

## 20. Rule Compliance Checklist
- [x] Direct-child Tier4 leaf route exists.
- [x] Business source, tests, mocks and locales are owned by the leaf.
- [x] Canonical folders are used; module-owned filenames receive the leaf prefix.
- [x] URL/API config is leaf-local and keeps existing URL values.
- [x] Documentation trio, host contract stub and isolated test harness exist.
- [ ] All five qualification gates and workflow splitting are approved only after the post-migration physical audit.
- [ ] Host test/typecheck/build/browser and accessibility execution remain `NOT_VERIFIED`.

## 21. Standalone Run, Mock and Test Harness
The leaf includes `contracts/host-stubs.d.ts`, `tests/harness/ManagerSalesOverviewHarness.tsx`, and `tests/harness/bootstrap.tsx`. The source overlay does not include a host package manifest, lockfile, TypeScript project config, or dependencies. Integrate the leaf into the host project and run its installed Vitest/TypeScript/build/browser commands; no standalone execution claim is made here.

## 22. Module Portability, Host Integration and Version History
The leaf owns code under standard category folders and has a canonical route/API config. Host stubs are declarations for isolated testing only and must not substitute for production host modules. RBG20+ carries out source moves in bounded, separately checkpointed batches. Live runtime verification remains `NOT_VERIFIED_HOST_RUNTIME`.

## Source-Derived Feature Inventory and User Flows

The following inventory and flow descriptions are retained from the source documentation. Legacy directory listings are excluded because the physical ownership structure is now the canonical leaf tree.

---

## Feature Inventory
| Feature | Route | What the User Can Do | Main API Calls | Status |
|---|---|---|---|---|
| fetchSalesOverview | `/manager/sales` | Uses the fetchSalesOverview workflow with typed request/response handling. | `GET /manager/sales/overview` | ✅ Implemented |
| fetchMembershipReport | `/manager/sales` | Uses the fetchMembershipReport workflow with typed request/response handling. | `GET /manager/sales/membership-report` | ✅ Implemented |
| fetchPendingPayments | `/manager/sales` | Uses the fetchPendingPayments workflow with typed request/response handling. | `GET /manager/sales/pending-payments` | ✅ Implemented |
| fetchAllMemberships | `/manager/sales` | Uses the fetchAllMemberships workflow with typed request/response handling. | `GET /manager/sales/all-memberships` | ✅ Implemented |

## User Flows & Interactions
### Flow 1: Review sales
1. Manager selects a sales view and date/search/page filters; the canonical screen identity is stored in `?view=`.
2. The sales logic propagates those parameters to the corresponding API request.
3. MSW returns filtered/paginated fixture data and totals.
4. The selected tab renders only its response contract.
