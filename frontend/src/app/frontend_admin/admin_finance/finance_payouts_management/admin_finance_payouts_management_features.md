---
feature: "finance_payouts_management"
owner_role: "admin"
module_version: 25
api_contract_source: "web-zip-extraction"
last_verified_date: "2027-01-02"
last_verified_commit: "NOT_AVAILABLE_NO_GIT_METADATA"
documentation_status: "current"
portability_score: "NOT_VERIFIED"
---

# Payouts Management — Canonical Feature Contract


> **Canonical-only frontend routing:** this module supports only its canonical route(s) in the role map. Retired frontend path aliases, catch-all dispatchers, duplicate route trees, and compatibility redirects are removed. Former frontend paths do not redirect. Domain-root `page.tsx` retains only the architecture-required redirect to its default canonical leaf. Backend API URL literals and verified request/response contracts are unchanged.


> Admin v47 clean-break source-level re-audit (2026-10-29): canonical-only routing, route-to-leaf mapping, TypeScript-family syntax, local import resolution, module boundaries, source-level safety patterns, mutation idempotency headers, form validation mapping, and available mock/test paths were statically rechecked. This is not an integrated host typecheck, production build, executed unit test, authenticated browser test, or proof of backend contract compliance. Remaining route/API/runtime exceptions are enumerated in the current audit_evidence/ directory.

## 1. Scope and Non-Scope

The Admin Payouts module gives administrators a read-oriented view of gym payout and profit-and-loss information. Users can switch between summary and P&L views, filter by month/gym/status, inspect KPI cards, and review sortable payout and P&L tables. The supplied frontend exposes no payout mutation endpoint, so the module does not invent one. It does not own finance write workflows outside the payout reporting contract.

**Owned artifacts:** local route entry, UI components, hooks, API clients, schemas/types, module state, mocks, tests and EN/HI locales listed in this document.

**Non-scope:** global application wiring, host `globals.css` token mapping, root Next.js rewrites, backend authorization/tenant isolation, and backend data migrations. These cannot be changed or proved from this role ZIP.

## 2. Screen Inventory

| Route / source route | Entry | Main view / evidence |
|---|---|---|
| `/frontend_admin/admin_finance/finance_payouts_management` | `page.tsx` | canonical route from leaf URL config; main view `admin_finance/finance_payouts_management/components/main_view/AdminFinancePayoutsManagementMain.tsx` |

**Page lifecycle entries:** `page.tsx` present; `loading.tsx` present; `error.tsx` present; `not-found.tsx` present.

## 3. Navigation Contract

- **Canonical leaf:** `frontend_admin/admin_finance/finance_payouts_management/`
- **URL config:** `config/admin_finance_payouts_management.url_config.ts`
- **Canonical route from config:** `/frontend_admin/admin_finance/finance_payouts_management`
- **Main view imported by page.tsx:** `admin_finance/finance_payouts_management/components/main_view/AdminFinancePayoutsManagementMain.tsx`.
- **URL literals in config:** `/frontend_admin/admin_finance/finance_payouts_management`, `/admin/payouts`, `/admin/payouts/pnl`, `/admin/payouts/kpis`

## 4. API Contract

**API client files:**
- `api/admin_finance_payouts_management_api.ts`
- `utils/AdminFinancePayoutsManagementApiResponse.ts` — leaf-local ApiResponse envelope validation and HTTP 400 field-error mapping.

**Exported API operations detected:**
- `fetchPayouts`
- `fetchPnL`
- `fetchKPIs`
- `fetchPayoutById`

**Endpoint literals in the feature URL config:**
- `/admin/payouts`
- `/admin/payouts/pnl`
- `/admin/payouts/kpis`

**Request/response authority:** use the API client, Zod schemas, TypeScript DTOs and local MSW handlers together. The host API transport implementation is absent; no response envelope, Blob handling, or auth behavior beyond local source evidence is certified here.

## 5. Query Key Registry

**Query key files:**
- `constants/AdminFinancePayoutsManagementQueryKeys.ts`

**Named keys/properties detected:**
- `ADMIN_PAYOUTS_QUERY_KEYS`
- `all`, `lists`, `list`, `details`, `detail`, `key`, `scopedKey(scope: AdminFinancePayoutsQueryTenantScope, ...)` — tenant/user isolated via `usePermissions()`.

**Config exports (`url_config.ts`):**
- Exports strictly `ADMIN_PAYOUTS_ROUTES` and `ADMIN_PAYOUTS_API`.

## 6. Mutation Inventory

**Mutation hooks:**
- No mutation-named hook file was detected; operations may reside in the main hook.

**Mutation operations detected in hook identifiers:**
- No mutation identifier was detected by the static symbol scan; verify source before adding actions.

**Safety note:** state-changing API calls must use the host-approved `Idempotency-Key: UUIDv4` behavior; static presence alone does not prove runtime uniqueness or retry correctness.

## 7. Permissions and Role Rules

- **Role container:** `frontend_admin/` → Admin role surface.
- **Frontend permission evidence:** `hooks/useAdminFinancePayoutsManagementLogic.ts` reads `usePermissions()` for tenant/user query cache isolation (`tenantId`, `userId`); server authorization remains backend-enforced.
- **Destructive/financial UI:** must remain behind the module’s documented confirmation/permission flow; backend authorization is not evaluated in this role-only audit.
- **Sensitive data:** list/detail masking behavior must remain feature-owned; no role-independent global business masking layer is introduced.

Role and tenant authorization must be enforced by the backend; frontend visibility is not a security boundary. Do not broaden privileges when repairing UI controls.

## 8. State Ownership

**Local state and data-flow hooks:**
- `state/useAdminFinancePayoutsManagementStore.ts`
- `hooks/useAdminFinancePayoutsManagementLogic.ts`

**Persistent module store files:**
- `state/useAdminFinancePayoutsManagementStore.ts`

Server data should remain in the approved TanStack Query layer; transient UI-only state belongs in the feature-local Zustand store or component state according to existing source ownership. Do not persist business entities or sensitive data in `localStorage`.

## 9. Offline and Reconnect Behavior

- No feature-local OfflineBanner/OfflineBlocker or browser online/offline listener was detected. Offline data retention and mutation prevention are NOT_VERIFIED in this leaf.

Do not report offline support as implemented unless the relevant banner/blocker or explicit network recovery logic is present in source and covered by tests.

## 10. Security and PII Rules

- Keep credentials, tokens and sensitive profile values out of browser storage, logs, toast text and mock persistence.
- Validate untrusted request/response data at documented Zod boundaries; do not invent schema constraints absent from source/API evidence.
- Escape/render backend-provided text as text; do not add `dangerouslySetInnerHTML`.
- Use URL-safety helpers for user-controlled download/navigation URLs when those flows exist.
- Do not treat client-side permission checks as backend authorization or tenant isolation.

**Feature-local schemas:**
- `schemas/AdminFinancePayoutsManagementSchemas.ts`

## 11. Accessibility Requirements

Static source inventory for this leaf: **13** `aria-*` attributes, **0** visible `<label>` elements and **4** status/alert roles were detected. A source count does not prove WCAG conformance.

- Every control must have an accessible name; error text should be programmatically associated with invalid fields.
- Keyboard focus must remain visible, dialog focus must be managed, Escape should close dismissible overlays, and sorting controls must be actual buttons or links with accessible sort state.
- Preserve semantic table headers and meaningful empty/loading/error announcements.
- Respect reduced-motion preferences for non-essential motion and verify contrast using the canonical host theme tokens.

## 12. Background Tasks

- No explicit timer, visibility-change, or animation-frame task was detected in this leaf.

Any asynchronous subscription, timer, or animation frame must have lifecycle cleanup. No background scheduler should be added without a documented feature requirement.

## 13. Feature Flags

- No named feature flag or feature-enabled switch was detected in the current leaf source.

Do not introduce a new feature flag or treat environment variables as a permission control without an approved product contract.

## 14. Cache Invalidation

**Invalidation calls detected in hooks:**
- No direct `invalidateQueries` call was detected in this hook inventory; inspect mutation behavior and query key ownership before adding invalidation.

**Query key files:** `constants/AdminFinancePayoutsManagementQueryKeys.ts`.

Mutations should invalidate only the query families affected by their real API changes. Avoid broad unrelated invalidation and avoid optimistic state changes without rollback handling.

## 15. Migration and Rollback

No database migration or backend schema migration is owned in this frontend leaf. Route changes must preserve the current URL config and be recorded in the role route-preservation matrix. Rollback for frontend-only changes is the versioned source patch plus restoration of the prior module route entry; host rewrites must be rolled back separately in the host repository because they are not included here.

## 16. Test Coverage Map

Co-located test sources verified in this leaf:
- `tests/hooks/useAdminFinancePayoutsManagementLogic.test.ts`
- `tests/scenarios/AdminFinancePayoutsManagementScenarios.test.ts`
- `tests/store/useAdminFinancePayoutsManagementStore.test.ts`
- `tests/utils/AdminFinancePayoutsManagementApiResponse.test.ts`
- `tests/utils/AdminFinancePayoutsManagementFormatCurrency.test.ts`
- `tests/utils/AdminFinancePayoutsManagementMaskListAmount.test.ts`

Test execution requires the host package manifest, installed test runner/dependencies, and authenticated runtime. Integrated execution is `DEFERRED_TO_HOST_RUNTIME` for this isolated role ZIP.

## 17. Architecture Exceptions

**Gate 3 disposition: `PASS_COHESIVE_WORKFLOW_EXCEPTION` (reviewed 2026-10-28).**

- **Rule ID:** Architecture Rules V1, Critical Frontend Structure Gate — Sub-Module Nesting/Qualification; V2.11 Section 0, 5-Gate Sub-Module Qualification Matrix, Gates 1, 2, 3 and 5.
- **Decision:** Keep `finance_payouts_management` as one autonomous leaf. `AdminPayoutsTabs.tsx` switches between the Summary and P&L Statement views inside the same page. The supplied tree has one canonical page route and no nested page route for either view. The feature contract describes a read/report workflow and one feature-owned API/state/filter boundary; the fact that two read operations use distinct endpoints does not alone establish independent frontend routes or lifecycle ownership.
- **Affected files:** `page.tsx`, `components/tabs/AdminFinancePayoutsManagementTabs.tsx`, `components/summary_table/AdminFinancePayoutsManagementSummaryTable.tsx`, `components/pnl_statement/AdminFinancePayoutsManagementPnLStatement.tsx`, `api/admin_finance_payouts_management_api.ts`, `hooks/useAdminFinancePayoutsManagementLogic.ts`, local mock fixtures/handlers and tests.
- **Risk:** Summary/P&L UI sections are distinct, and independent lifecycle evidence discovered later could warrant a sibling leaf.
- **Compensating controls:** Keep view-specific components and types locally separated; retain local fixtures/tests and the centralized URL config; keep file ceilings and no-sibling-import rules; re-evaluate if either view gets a separate verified route or independent state/API lifecycle.
- **Review / expiry:** Review by 2026-11-28 or sooner if separate routable capability evidence is supplied.
- **Approval status:** Canonical cohesive-workflow exception; no new route or API behavior is inferred.
## 18. Known Contract Gaps

- `The payout backend status enum remains ambiguous; only values present in supplied type/schema evidence are accepted.`

Additional host limits applying to all modules: host `package.json`, `tsconfig`, Next.js rewrite config, `globals.css`, API transport, live service and authenticated browser state are absent. Relevant items remain `DEFERRED_TO_HOST_RUNTIME`, `OUTSIDE_SUPPLIED_SCOPE`, or `BLOCKED_BY_SUPPLIED_CONTRACT` rather than PASS.

## 19. Rule Compliance Checklist

| # | Verification item | Status | Evidence / limitation |
|---:|---|---|---|
| 01 | Autonomous feature leaf has a page entry | `PASS` | page.tsx |
| 02 | Feature-local documentation trio exists | `PASS` | `admin_finance_payouts_management_features.md`, `admin_finance_payouts_management_forbidden.md`, `admin_finance_payouts_management_theme_contract.md` present in this leaf; physical existence only, content compliance not implied |
| 03 | Central URL config exists | `PASS` | config directory inventory |
| 04 | API service is feature-local | `PASS` | api directory inventory |
| 05 | Zod schema exists | `PASS` | schemas directory inventory |
| 06 | Type contracts exist | `PASS` | types directory inventory |
| 07 | Module state is feature-local | `PASS` | state directory inventory |
| 08 | Feature-local mock handlers exist | `PASS` | mocks directory inventory |
| 09 | Feature-local fixture files exist | `PASS` | mocks directory inventory |
| 10 | Co-located test suite exists | `PASS` | tests directory inventory |
| 11 | EN locale exists | `PASS` | locale file inventory |
| 12 | HI locale exists | `PASS` | locale file inventory |
| 13 | Page loading state exists | `PASS` | loading.tsx |
| 14 | Page error boundary exists | `PASS` | error.tsx |
| 15 | Page not-found boundary exists | `PASS` | not-found.tsx |
| 16 | Accessible attributes are present in UI source | `PASS` | 13 aria attributes; 0 labels |
| 17 | Loading/error status announcements are present | `PASS` | 4 status/alert roles |
| 18 | Mutation idempotency behavior | `NOT_VERIFIED` | source scan cannot prove UUID format or retry semantics |
| 19 | API envelopes match host runtime | `DEFERRED_TO_HOST_RUNTIME` | host @/lib/api implementation absent |
| 20 | TypeScript semantic typecheck | `DEFERRED_TO_HOST_RUNTIME` | host tsconfig/package manifest absent |
| 21 | ESLint and dependency-boundary rules | `DEFERRED_TO_HOST_RUNTIME` | host lint config and dependency graph absent |
| 22 | Unit/component tests execute | `DEFERRED_TO_HOST_RUNTIME` | host package scripts and test dependencies absent |
| 23 | Playwright browser E2E executes | `DEFERRED_TO_HOST_RUNTIME` | host app/authenticated runtime absent |
| 24 | Keyboard interaction verified in browser | `DEFERRED_TO_HOST_RUNTIME` | source and unit tests exist; live browser unavailable |
| 25 | 320px layout verified in browser | `DEFERRED_TO_HOST_RUNTIME` | no browser runtime in isolated archive |
| 26 | 375px layout verified in browser | `DEFERRED_TO_HOST_RUNTIME` | no browser runtime in isolated archive |
| 27 | 768px layout verified in browser | `DEFERRED_TO_HOST_RUNTIME` | no browser runtime in isolated archive |
| 28 | 1024px layout verified in browser | `DEFERRED_TO_HOST_RUNTIME` | no browser runtime in isolated archive |
| 29 | 1440px layout verified in browser | `DEFERRED_TO_HOST_RUNTIME` | no browser runtime in isolated archive |
| 30 | Host auth/RBAC enforcement verified | `OUTSIDE_SUPPLIED_SCOPE` | backend and host auth source absent |
| 31 | Tenant isolation verified end-to-end | `OUTSIDE_SUPPLIED_SCOPE` | backend and host auth source absent |
| 32 | Theme token mapping in globals.css verified | `OUTSIDE_SUPPLIED_SCOPE` | canonical host globals.css not included |
| 33 | Reduced-motion behavior browser-tested | `DEFERRED_TO_HOST_RUNTIME` | browser media emulation not available |
| 34 | Screen-reader semantics tested | `DEFERRED_TO_HOST_RUNTIME` | assistive-technology runtime unavailable |
| 35 | Host-stub declarations exist for isolated compilation | `PASS` | contracts/host-stubs.d.ts; must be excluded from host compilation |
| 36 | Standalone MSW test bootstrap exists | `PASS` | tests/harness/bootstrap.ts |
| 37 | Canonical mock scenario registry exists | `PASS` | mocks/scenarios inventory |
| 38 | Mock timeout/unauthorized scenario source is present | `PASS` | Scenario helper source exists; runtime execution remains deferred. |

## 20. Standalone Run, Mock & Test Harness

**Primary route:** the source route listed in Section 2. **Module path:** `frontend_admin/admin_finance/finance_payouts_management/`.

**Tests:** in a complete host checkout, run the repository's approved test command scoped to this leaf, for example `npm run test -- frontend_admin/admin_finance/finance_payouts_management/tests`. This archive has no root `package.json` or test-runner config, so the command cannot be run here and is not represented as passing.

**Mocks:** fixtures and handlers listed below provide the current source-owned mock boundary:
- `mocks/fixtures/AdminFinancePayoutsManagementMockFixtures.ts`
- `mocks/handlers/AdminFinancePayoutsManagementMockHandlers.ts`
- `mocks/scenarios/admin_finance_payouts_management.scenarios.ts`

**Scenario support source:**
- `mocks/scenarios/admin_finance_payouts_management.scenarios.ts`

Active scenarios use the feature-owned handler arrays. The scenario helper can inject `SERVER_500`, a 15-second `TIMEOUT`, or `UNAUTHORIZED` failure envelopes against a caller-supplied verified route. `EMPTY` requires a caller-supplied response payload that matches the endpoint's real schema; the helper never guesses this shape. Contract-blocked modules retain their blocked disposition rather than creating fake endpoints. Scenario test sources are present, but test execution is `DEFERRED_TO_HOST_RUNTIME` because host dependencies and scripts are absent. Test credentials are not embedded in this ZIP; use host-approved non-production test identities only.

## 21. Module Portability & Host Integration Guide

1. **Copy the leaf** `frontend_admin/admin_finance/finance_payouts_management/` without sibling business modules.
3. **Provide verified host infrastructure** for `@/lib/api`, logging, auth/session, socket clients, global zero-business UI primitives, theme tokens and localization. Only use dependencies actually imported by this leaf.
4. **Run validation** using host `tsc --noEmit`, lint, module unit tests/MSW, production build and Playwright E2E. None of these host-dependent commands is claimed to pass from this isolated archive.

### Approved External Dependencies

**Host/application infrastructure imports found in this leaf:**
- Leaf-local copies replace prior `admin_navigation` shell imports (`AdminFinancePayoutsManagementErrorFallback`, `AdminFinancePayoutsManagementPagination`, `AdminFinancePayoutsManagementStatCard`, `AdminFinancePayoutsManagementTableSkeleton`, `AdminFinancePayoutsManagementSearchableDropdown`, `AdminFinancePayoutsManagementNotFound`, `useAdminFinancePayoutsManagementUrlQuerySync`).
- External host imports: `@/lib/api`, `@/lib/usePermissions`, `@/components/ui/CopyButton`.

**Potential business-module imports outside this leaf:**
- No cross-feature business import specifiers were detected by the literal import scan; this does not replace host ESLint boundary execution.

`contracts/host-stubs.d.ts`, `tests/harness/bootstrap.ts`, a provider harness, and a module-owned scenario registry are included where an API contract exists. The host stub is an isolated-zip fallback and MUST be excluded from the full host TypeScript compilation so it cannot shadow or merge with real host contracts. Host runtime and strict semantic compilation remain unverified.

## 22. Deliverables & Version History

| Version | Date | Revision | Evidence / status |
|---|---|---|---|
| v34-audit | 2026-10-27 | Replaced unresolved documentation template expressions with source-derived import inventories; completed deeper static rule and repair evidence review. | Source-level review only; portability score **NOT_VERIFIED** until host compile/test/browser checks and all eight portability gates pass. |

**Portability score:** `NOT_VERIFIED` (not 8/8). The eight gates—ZIP self-sufficiency, zero cross-module imports, complete mutable mock scenarios, standalone harness, token integrity, all three async states, mutation safety, and responsive viewport coverage—must each be independently evidenced before an 8/8 claim is valid.


## RBG37 — URL path-segment safety (source-backed repair)
The existing ADMIN_PAYOUTS_DETAIL_URL dynamic URL builder refuses empty, whitespace-only, `.` or `..` identifiers before inserting a dynamic path segment. Other identifiers remain `encodeURIComponent` encoded. The endpoint shape is unchanged. Feature-local regression coverage checks the existing ordinary URL, encoded delimiters, and fail-closed reserved identifiers. External backend authorization and live API reachability remain `DEFERRED_TO_HOST_RUNTIME`; this does not close ISSUE-182 or ISSUE-229/230.


### RBG 65 — controlled pagination correctness
Mock GET pagination: page and limit reject zero, negative, fractional, exponent, nonfinite, whitespace and unsafe-integer inputs. Each endpoint retains its existing defaults; production API routes/fixtures and response envelopes remain unchanged. New module-owned regression tests authored; full MSW/Vitest and host integration not executed.


### RBG 66 — controlled pagination correctness
Untrusted page changes from the URL synchronization adapter now accept only positive safe integer values. Invalid decimals, exponent strings, Infinity, zero and unsafe integers fall back to page one before updating leaf store; valid integer pages preserve behavior. Hook integration/host tests remain unexecuted.

### v25 — Audit, Fixes & Re-verification
- Added `generateMetadata()` in thin Server Component `page.tsx` and semantic `<main>` + `<h1>` + `AdminFinancePayoutsManagementSectionErrorBoundary` (isolating KPIs, SummaryTable, and PnLStatement independently) in `AdminFinancePayoutsManagementMain.tsx`.
- Added `isSamePayoutsTenantScope` (checking `queryKey[1]` matching `ADMIN_PAYOUTS_QUERY_KEYS.scopedKey`) + memoized `tenantScope` across all 3 `placeholderData` guards (`payoutsQuery`, `pnlQuery`, `kpiQuery`), plus `utils/AdminFinancePayoutsManagementSafeError.ts` (safe 4xx plain-text passthrough; 5xx/raw JS/SQL/HTML masked).
- Upgraded `AdminFinancePayoutsManagementSearchableDropdown.tsx` to `createPortal(..., document.body)` at `fixed z-40` with viewport clamping, auto-flip, capture `scroll`/`resize` listeners, trigger+portal outside-click check, focus restoration, removal of dead `animate-in`/`fade-in`/`zoom-in-95`, and standalone `admin_finance_payouts_management.searchableDropdown.*` keys.
- Updated `SummaryTable` (`thead z-10`, corner `th z-20`, `min-w-200`, `motion-reduce:hidden` on spinner, removed redundant `overflow-x-auto`) and `PnLStatement` (`thead z-10`, corner `th z-20`, `min-w-240`, removed redundant `overflow-x-auto`).
- Updated `loading.tsx` (`role="status"`, `aria-live="polite"`, `aria-busy="true"`, localized `sr-only`), `AdminFinancePayoutsManagementErrorFallback.tsx` (standalone `admin_finance_payouts_management.errorFallback.*` keys + `h2`), `AdminFinancePayoutsManagementNotFound.tsx` (standalone `admin_finance_payouts_management.notFound.*` keys + `h2`), `contracts/host-stubs.d.ts` (1:1 parity), and `mocks/scenarios/admin_finance_payouts_management.scenarios.ts` (UUIDv4 `EMPTY` `requestId` + mandatory `error` field on failures; GET-only handler preserved).
- Corrected stale Section 21 imports inventory.
- **Business file count:** 52 business `.ts`/`.tsx` files excluding `tests/`, `mocks/`, `contracts/` (79 total files) — retains `PASS_COHESIVE_WORKFLOW_EXCEPTION` (single canonical route switching Summary & P&L views).
- **Known open gaps (`⚠️`):** `PAYOUT_MONTH_OPTIONS` (`2026-03..2026-06`) and `PAYOUT_GYM_OPTIONS` (`g1..g4`) are static hardcoded dropdown options (`CONTRACT_MISSING` lookup endpoint); `PAYOUTS_DEFAULT_CURRENCY_CODE = 'INR'` hardcoded fallback (`CONTRACT_MISSING`); payout backend status enum ambiguous; live backend/OpenAPI/RBAC/Playwright/7-viewport/Web Vitals checks deferred to host runtime.

### Unit 18 Deep Parity Audit & Fixes (2026-12-29)
- **Fixed P0 Zod crash on live BE DTO (`Schemas.ts` + `Types.ts`):** BE emits `null` for `paidOn`/`approvedBy`/`approvedAt`/`rejectionReason`, which failed `gymPayoutSchema` on live `/api/v1/admin/payouts` responses. Added nullable transforms plus optional `currency` & `*Minor` fields on `GymPayout`, `PnLEntry`, `PayoutsKPIData`, and `pnLEntrySchema`.
- **Fixed P0 status enum parity (`api.ts` + `MockHandlers.ts`):** uppercased `status` query param in `buildQuery()` to match BE `PayoutStatusFilter` (`ALL|PENDING|PROCESSING|PAID|FAILED`).
- **Removed hardcoded `PAYOUTS_DEFAULT_CURRENCY_CODE` (`KPIs.tsx`, `SummaryTable.tsx`, `PnLStatement.tsx`, `PnLStatementCell.tsx`):** threaded `kpis.currency`, `p.currency`, and `row.currency` directly into `AdminPayoutsFormatCurrency`.
- **Fixed sticky table z-index layering on BOTH tables (`SummaryTable.tsx` & `PnLStatement.tsx`):** corner header `th` `z-20 -> z-10`, body sticky `td` dropped `z-10`.
- **Fixed misplaced KPI i18n keys (`en.json` & `hi.json`):** moved orphaned root `admin_payouts_kpis.{auto_afterDeductions,auto_allGymsCombined,auto_payrollOps,auto_awaitingTransfer}` inside `payouts.admin_payouts_kpis` (caught via live Playwright check).
- **Updated mocks & added regression test:** added `currency: 'INR'` to `MOCK_PAYOUTS`, `MOCK_PNL`, `MOCK_PAYOUTS_KPI`; added `tests/components/AdminFinancePayoutsParityAndSticky.test.tsx`.
- **Remaining honest gaps (`⚠️`):** `PAYOUT_MONTH_OPTIONS` (`2026-03..2026-06`) and `PAYOUT_GYM_OPTIONS` static UUIDs (`CONTRACT_MISSING` lookup endpoint); live backend/Redis/auth roundtrip remains `DEFERRED_TO_HOST_RUNTIME`.

### Audit & Deep Business-Logic Parity Repair (2027-01-02)
- Fixed **P0 live `409 Conflict` bug**: extracted `AdminFinancePayoutsManagementRowActions.tsx` gating **Settle** to `pending`/`processing` and **Reject** strictly to `pending` (matching backend `SETTLEABLE_PAYOUT_STATUSES = Set(['PENDING', 'PROCESSING'])` and `REJECTABLE_PAYOUT_STATUSES = Set(['PENDING'])`).
- Added accessible module-local `AdminFinancePayoutsManagementConfirmDialog.tsx` (`role="dialog"`, `z-30`, Escape close, EN/HI keys, `motion-reduce:hidden`) eliminating single-click financial settlement/rejection.
- Removed direct `@/lib/api` import from `SummaryTable.tsx`; centralized `decidePayout()` + `payoutDecisionSchema` in `api/admin_finance_payouts_management_api.ts`, added retry-safe `Idempotency-Key` `useRef<Map<string, string>>`, and routed errors through `getSafeAdminFinancePayoutsErrorMessage()`.
- Replaced hardcoded `<IndianRupee />` in `KPIs.tsx` with `<Wallet />` and localized all settle/reject/confirm strings into `admin_finance_payouts_management_{en,hi}.json`.
- Fixed pre-existing failing test `AdminFinancePayoutsParityAndSticky.test.tsx` (wrapped `SummaryTable` in `QueryClientProvider` + added `processing` hides Reject / confirm dialog regression test).
