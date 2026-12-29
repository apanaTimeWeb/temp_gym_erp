---
feature: "finance_branch_profit_and_loss"
owner_role: "admin"
module_version: 25
api_contract_source: "web-zip-extraction"
last_verified_date: "2026-12-29"
last_verified_commit: "NOT_AVAILABLE_NO_GIT_METADATA"
documentation_status: "current"
portability_score: "NOT_VERIFIED"
---

# Finance Pnl Report — Canonical Feature Contract


> **Canonical-only frontend routing:** this module supports only its canonical route(s) in the role map. Retired frontend path aliases, catch-all dispatchers, duplicate route trees, and compatibility redirects are removed. Former frontend paths do not redirect. Domain-root `page.tsx` retains only the architecture-required redirect to its default canonical leaf. Backend API URL literals and verified request/response contracts are unchanged.


> Admin v47 clean-break source-level re-audit (2026-10-29): canonical-only routing, route-to-leaf mapping, TypeScript-family syntax, local import resolution, module boundaries, source-level safety patterns, mutation idempotency headers, form validation mapping, and available mock/test paths were statically rechecked. This is not an integrated host typecheck, production build, executed unit test, authenticated browser test, or proof of backend contract compliance. Remaining route/API/runtime exceptions are enumerated in the current audit_evidence/ directory.

## 1. Scope and Non-Scope

The `finance_branch_profit_and_loss` autonomous admin feature owns its route-entry UI and the feature-local code listed below.

**Owned artifacts:** local route entry, UI components, hooks, API clients, schemas/types, module state, mocks, tests and EN/HI locales listed in this document.

**Non-scope:** global application wiring, host `globals.css` token mapping, root Next.js rewrites, backend authorization/tenant isolation, and backend data migrations. These cannot be changed or proved from this role ZIP.

## 2. Screen Inventory

| Route / source route | Entry | Main view / evidence |
|---|---|---|
| `/frontend_admin/admin_finance/finance_branch_profit_and_loss` | `page.tsx` | canonical route from leaf URL config; main view `admin_finance/finance_branch_profit_and_loss/components/main_view/AdminFinanceBranchProfitAndLoss.tsx` |

**Page lifecycle entries:** `page.tsx` present; `loading.tsx` present; `error.tsx` present; `not-found.tsx` present.

## 3. Navigation Contract

- **Canonical leaf:** `frontend_admin/admin_finance/finance_branch_profit_and_loss/`
- **URL config:** `config/admin_finance_branch_profit_and_loss.url_config.ts` (exports strictly `ADMIN_FINANCE_PNL_ROUTES` and `ADMIN_FINANCE_PNL_API`)
- **Canonical route from config:** `/frontend_admin/admin_finance/finance_branch_profit_and_loss`
- **Main view imported by page.tsx:** `admin_finance/finance_branch_profit_and_loss/components/main_view/AdminFinanceBranchProfitAndLoss.tsx`.
- **URL literals in config:** `/frontend_admin/admin_finance/finance_branch_profit_and_loss`, `/frontend_admin/admin_dashboard/dashboard_overview`, `/frontend_admin/admin_gyms/gyms_branches_directory`, `/frontend_admin/admin_finance_performance/admin_finance/admin_finance_pnl`

## 4. API Contract

**API client files:**
- `api/admin_finance_branch_profit_and_loss_api.ts`
- `utils/AdminFinanceBranchProfitAndLossApiResponse.ts` — leaf-local ApiResponse envelope validation and HTTP 400 field-error mapping.

**Exported API operations detected:**
- `fetchBranchPnl`

- **Endpoint literals in the feature URL config:** `/api/v1/admin/finance/branch-pnl` (`ADMIN_FINANCE_PNL_API.list`).

**Request/response authority:** use the API client, Zod schemas, TypeScript DTOs and local MSW handlers together. The host API transport implementation is absent; no response envelope, Blob handling, or auth behavior beyond local source evidence is certified here.

## 5. Query Key Registry

**Query key files:**
- `constants/AdminFinanceBranchProfitAndLossQueryKeys.ts`

**Named keys/properties detected:**
- `ADMIN_FINANCE_PNL_QUERY_KEYS`
- `all`
- `list`
- `key`
- `scopedKey`
- `AdminFinancePnlQueryTenantScope`

## 6. Mutation Inventory

**Mutation hooks:**
- No mutation-named hook file was detected; operations may reside in the main hook.

**Mutation operations detected in hook identifiers:**
- No mutation identifier was detected by the static symbol scan; verify source before adding actions.

**Safety note:** state-changing API calls must use the host-approved `Idempotency-Key: UUIDv4` behavior; static presence alone does not prove runtime uniqueness or retry correctness.

## 7. Permissions and Role Rules

Permission-related source evidence:
- `components/breakdown/AdminFinanceBranchProfitAndLossBreakdownBar.tsx:14` — `* @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view la`
- `components/breakdown/AdminFinanceBranchProfitAndLossRowBreakdown.tsx:21` — `* @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view la`
- `components/charts/AdminFinanceBranchProfitAndLossCharts.tsx:25` — `* @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view la`
- `components/empty_state/AdminFinanceBranchProfitAndLossEmptyState.tsx:24` — `* @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view la`
- `components/kpis/AdminFinanceBranchProfitAndLossKPIs.tsx:22` — `* @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view la`
- `components/main_view/AdminFinanceBranchProfitAndLoss.tsx:19` — `* @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view la`
- `components/main_view/AdminFinanceBranchProfitAndLoss.tsx:66` — `canExport={sortedData.length > 0 && !isError}`
- `components/period_selector/AdminFinanceBranchProfitAndLossPeriodSelector.tsx:16` — `* @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view la`
- `components/period_selector/AdminFinanceBranchProfitAndLossPeriodSelector.tsx:22` — `canExport,`
- `components/period_selector/AdminFinanceBranchProfitAndLossPeriodSelector.tsx:45` — `<button type="button" disabled={!canExport} title={!canExport ? t('finance.admin_finance_tabs.exportNoRows') : undefined} onClick=`
- `components/table/AdminFinanceBranchProfitAndLossTable.tsx:30` — `* @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view la`
- `components/table/AdminFinanceBranchProfitAndLossTableSortIcon.tsx:14` — `* @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view la`

Role and tenant authorization must be enforced by the backend; frontend visibility is not a security boundary. Do not broaden privileges when repairing UI controls.

## 8. State Ownership

**Local state and data-flow hooks:**
- `hooks/useAdminFinanceBranchProfitAndLossLogic.ts` (consumes `@/lib/usePermissions` `tenantId`/`userId` for tenant-scoped query keys)
- `hooks/useAdminFinanceBranchProfitAndLossUrlQuerySync.ts`

**Persistent module store files:**
- No module-owned Zustand store was detected.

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
- `schemas/AdminFinanceBranchProfitAndLossSchemas.ts`

## 11. Accessibility Requirements

Static source inventory for this leaf: **6** `aria-*` attributes, **0** visible `<label>` elements and **1** status/alert roles were detected. A source count does not prove WCAG conformance.

- Every control must have an accessible name; error text should be programmatically associated with invalid fields.
- Keyboard focus must remain visible, dialog focus must be managed, Escape should close dismissible overlays, and sorting controls must be actual buttons or links with accessible sort state.
- Preserve semantic table headers and meaningful empty/loading/error announcements.
- Respect reduced-motion preferences for non-essential motion and verify contrast using the canonical host theme tokens.

## 12. Background Tasks

- `components/main_view/AdminFinanceBranchProfitAndLoss.tsx`

Any asynchronous subscription, timer, or animation frame must have lifecycle cleanup. No background scheduler should be added without a documented feature requirement.

## 13. Feature Flags

- No named feature flag or feature-enabled switch was detected in the current leaf source.

Do not introduce a new feature flag or treat environment variables as a permission control without an approved product contract.

## 14. Cache Invalidation

**Invalidation calls detected in hooks:**
- No direct `invalidateQueries` call was detected in this hook inventory; inspect mutation behavior and query key ownership before adding invalidation.

**Query key files:** `constants/AdminFinanceBranchProfitAndLossQueryKeys.ts`.

Mutations should invalidate only the query families affected by their real API changes. Avoid broad unrelated invalidation and avoid optimistic state changes without rollback handling.

## 15. Migration and Rollback

No database migration or backend schema migration is owned in this frontend leaf. Route changes must preserve the current URL config and be recorded in the role route-preservation matrix. Rollback for frontend-only changes is the versioned source patch plus restoration of the prior module route entry; host rewrites must be rolled back separately in the host repository because they are not included here.

## 16. Test Coverage Map

Co-located test sources verified in this leaf:
- `tests/AdminFinanceBranchProfitAndLossCsvExport.test.ts`
- `tests/AdminFinanceBranchProfitAndLossFixtureByPeriod.test.ts`
- `tests/scenarios/AdminFinanceBranchProfitAndLossScenarios.test.ts`
- `tests/useAdminFinanceBranchProfitAndLossLogic.test.ts`
- `tests/utils/AdminFinanceBranchProfitAndLossApiResponse.test.ts`
- `tests/utils/AdminFinanceBranchProfitAndLossFormatCurrency.test.ts`
- `tests/utils/AdminFinanceBranchProfitAndLossFormatters.test.ts`

Test execution requires the host package manifest, installed test runner/dependencies, and authenticated runtime. Integrated execution is `DEFERRED_TO_HOST_RUNTIME` for this isolated role ZIP.

## 17. Architecture Exceptions

- No `architecture-exception:` source annotation was detected in this leaf.

Any exception must include rule ID, reason, affected files, risk, compensating control, review/expiry date and approver where required. The absence of an annotation does not establish that no undocumented deviation exists.

## 18. Known Contract Gaps

- `CSV/Blob/file-download transport depends on host `@/lib/api` behavior; the host transport implementation is absent from the supplied role archive.`
- `The current typed API client points to a `/frontend_admin/...` route-shaped path rather than a verified API endpoint; whether that path is an API proxy or UI route is CONTRACT_AMBIGUOUS. Preserve the supplied literal and confirm host dispatch before changing it.`
- `Host route alias and API dispatch precedence require host Next.js rewrite/proxy configuration, which is outside the supplied archive.`

Additional host limits applying to all modules: host `package.json`, `tsconfig`, Next.js rewrite config, `globals.css`, API transport, live service and authenticated browser state are absent. Relevant items remain `DEFERRED_TO_HOST_RUNTIME`, `OUTSIDE_SUPPLIED_SCOPE`, or `BLOCKED_BY_SUPPLIED_CONTRACT` rather than PASS.

## 19. Rule Compliance Checklist

| # | Verification item | Status | Evidence / limitation |
|---:|---|---|---|
| 01 | Autonomous feature leaf has a page entry | `PASS` | page.tsx |
| 02 | Feature-local documentation trio exists | `PASS` | `admin_finance_branch_profit_and_loss_features.md`, `admin_finance_branch_profit_and_loss_forbidden.md`, `admin_finance_branch_profit_and_loss_theme_contract.md` present in this leaf; physical existence only, content compliance not implied |
| 03 | Central URL config exists | `PASS` | config directory inventory |
| 04 | API service is feature-local | `PASS` | api directory inventory |
| 05 | Zod schema exists | `PASS` | schemas directory inventory |
| 06 | Type contracts exist | `PASS` | types directory inventory |
| 07 | Module state is feature-local | `NOT_VERIFIED` | state directory inventory |
| 08 | Feature-local mock handlers exist | `PASS` | mocks directory inventory |
| 09 | Feature-local fixture files exist | `PASS` | mocks directory inventory |
| 10 | Co-located test suite exists | `PASS` | tests directory inventory |
| 11 | EN locale exists | `PASS` | locale file inventory |
| 12 | HI locale exists | `PASS` | locale file inventory |
| 13 | Page loading state exists | `PASS` | loading.tsx |
| 14 | Page error boundary exists | `PASS` | error.tsx |
| 15 | Page not-found boundary exists | `PASS` | not-found.tsx |
| 16 | Accessible attributes are present in UI source | `PASS` | 6 aria attributes; 0 labels |
| 17 | Loading/error status announcements are present | `PASS` | 1 status/alert roles |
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

**Primary route:** the source route listed in Section 2. **Module path:** `frontend_admin/admin_finance/finance_branch_profit_and_loss/`.

**Tests:** in a complete host checkout, run the repository's approved test command scoped to this leaf, for example `npm run test -- frontend_admin/admin_finance/finance_branch_profit_and_loss/tests`. This archive has no root `package.json` or test-runner config, so the command cannot be run here and is not represented as passing.

**Mocks:** fixtures and handlers listed below provide the current source-owned mock boundary:
- `mocks/fixtures/AdminFinanceBranchProfitAndLossFixtureByPeriod.ts`
- `mocks/fixtures/AdminFinanceBranchProfitAndLossMockFixtures.ts`
- `mocks/handlers/AdminFinanceBranchProfitAndLossMockHandlers.ts`
- `mocks/scenarios/admin_finance_branch_profit_and_loss.scenarios.ts`

**Scenario support source:**
- `mocks/scenarios/admin_finance_branch_profit_and_loss.scenarios.ts`

Active scenarios use the feature-owned handler arrays. The scenario helper can inject `SERVER_500`, a 15-second `TIMEOUT`, or `UNAUTHORIZED` failure envelopes against a caller-supplied verified route. `EMPTY` requires a caller-supplied response payload that matches the endpoint's real schema; the helper never guesses this shape. Contract-blocked modules retain their blocked disposition rather than creating fake endpoints. Scenario test sources are present, but test execution is `DEFERRED_TO_HOST_RUNTIME` because host dependencies and scripts are absent. Test credentials are not embedded in this ZIP; use host-approved non-production test identities only.

## 21. Module Portability & Host Integration Guide

1. **Copy the leaf** `frontend_admin/admin_finance/finance_branch_profit_and_loss/` without sibling business modules.
3. **Provide verified host infrastructure** for `@/lib/api`, logging, auth/session, socket clients, global zero-business UI primitives, theme tokens and localization. Only use dependencies actually imported by this leaf.
4. **Run validation** using host `tsc --noEmit`, lint, module unit tests/MSW, production build and Playwright E2E. None of these host-dependent commands is claimed to pass from this isolated archive.

### Approved External Dependencies

**Host/application infrastructure imports found in this leaf:**
- `@/app/frontend_admin/admin_navigation/components/progress_bar/AdminNavigationLayoutProgressBar`
- `@/app/frontend_admin/admin_navigation/config/admin_navigation_layout_shell.url_config`
- `@/app/frontend_admin/admin_navigation/types/AdminNavigationLayoutProgressBarTypes`
- `@/app/frontend_admin/admin_navigation/utils/AdminNavigationLayoutChartThemeTokens`
- `@/lib/api`

**Potential business-module imports outside this leaf:**
- No cross-feature business import specifiers were detected by the literal import scan; this does not replace host ESLint boundary execution.

`contracts/host-stubs.d.ts`, `tests/harness/bootstrap.ts`, a provider harness, and a module-owned scenario registry are included where an API contract exists. The host stub is an isolated-zip fallback and MUST be excluded from the full host TypeScript compilation so it cannot shadow or merge with real host contracts. Host runtime and strict semantic compilation remain unverified.

## 22. Deliverables & Version History

| Version | Date | Revision | Evidence / status |
|---|---|---|---|
| v34-audit | 2026-10-27 | Replaced unresolved documentation template expressions with source-derived import inventories; completed deeper static rule and repair evidence review. | Source-level review only; portability score **NOT_VERIFIED** until host compile/test/browser checks and all eight portability gates pass. |

**Portability score:** `NOT_VERIFIED` (not 8/8). The eight gates—ZIP self-sufficiency, zero cross-module imports, complete mutable mock scenarios, standalone harness, token integrity, all three async states, mutation safety, and responsive viewport coverage—must each be independently evidenced before an 8/8 claim is valid.


### Admin v51 RBG 32 — API validation path safety (2026-11-01)

Canonical HTTP 400 `validationErrors` are mapped to React Hook Form only when each segment of the supplied field path exists as an own property of the current form values. Unknown nested paths, prototype names and missing array indices are not mapped. Valid root, nested and existing indexed paths remain supported. Other affected leaves retain their documented exact-field validation contract; verification evidence is in `audit_evidence/ADMIN_V51_RBG32_FIELD_PATH_LEDGER.csv`. This is source-level behavior, not executed Vitest/host certification.

### RBG 84 — Spreadsheet export control-prefix safety
The existing Finance P&L CSV field-escaping rule now also recognizes leading LF, other ASCII control/whitespace and BOM before formula characters. Financial numeric precision and the existing exported column order remain unchanged. The original value escaping and export date-key contract remain otherwise intact.
### RBG 89 — Branch P&L export lifecycle (2026-11-01)
The feature now owns a module-local, tested browser download helper. Temporary anchors are mounted before click and removed in all outcomes; Blob URLs are revoked after success and on browser exceptions. On failure, the UI uses generic localized feedback (no raw browser/transport diagnostic). Existing CSV content, binary transport contracts, endpoint URLs and export filenames remain unchanged. Browser/Playwright verification is NOT_EXECUTED; this is a source-level repair.

### RBG 92 — negative numeric CSV amounts
Real finite numeric revenue, expenses, profit and margin cells retain their numeric CSV representation even when negative; user-controlled text still receives the prior formula-prefix neutralization (including BOM/control-prefixed formulas). CSV columns and contract formats are otherwise unchanged. Actual spreadsheet consumers remain host-test dependent.

### Unit 15 Source Audit & Hardening (v25 — 2026-12-22)
- Executable business source files: `37` (was `35` + new `AdminFinanceBranchProfitAndLossSafeError.ts` and `AdminFinanceBranchProfitAndLossSectionErrorBoundary.tsx`). All files obey hard line ceilings (`components <= 300`, `hooks <= 150`, `utils <= 120`, `schemas/types/api <= 200`).
- Added `<main>`, standalone `<h1>` (`admin_finance_branch_profit_and_loss.header.{title,subtitle}`), `motion-reduce:hidden` spinner, safe 4xx/5xx error redaction via `AdminFinanceBranchProfitAndLossSafeError.ts`, and `AdminFinanceBranchProfitAndLossSectionErrorBoundary` wrapping KPIs, Charts, and Table.
- Fixed `useAdminFinanceBranchProfitAndLossLogic.ts` cross-tenant `placeholderData` leak on both queries (`filteredQuery` and `aggregateQuery`) via `isSamePnlTenantScope`, memoized `rawData` + `aggregates`, and exposed `errorMessage`.
- Fixed `page.tsx` dotted `getTranslations('finance.metadata')` -> flat `getTranslations('finance')`.
- Fixed `loading.tsx` with `role="status" aria-live="polite" aria-busy="true"`, `sr-only` label, `bg-card` inner contrast, `z-10` sticky header skeleton, and unique React keys.
- Fixed `AdminFinanceBranchProfitAndLossTable.tsx` (`thead z-10`, sticky corner `th z-20`, `min-w-200`, removed redundant `overflow-x-auto`) and `AdminFinanceBranchProfitAndLossCharts.tsx` (empty donut `role="status"`, distinct 5th chart color `danger`).
- Aligned `contracts/host-stubs.d.ts` 1:1 with `src/lib/api.ts` and `src/lib/display_value.ts`; updated `mocks/scenarios/admin_finance_branch_profit_and_loss.scenarios.ts` (`EMPTY` UUIDv4 `requestId`, mandatory `error` field) and strengthened `Scenarios.test.ts`.
- Honest remaining gaps (`CONTRACT_AMBIGUOUS` / `CONTRACT_MISSING` / `⚠️`): `ADMIN_FINANCE_PNL_API.list` points to `/frontend_admin/admin_finance_performance/admin_finance/admin_finance_pnl` (preserved verbatim; do not invent backend URL); currency code is omitted by backend contract so `AdminFinanceFormatCurrency(..., undefined, locale)` renders `—`; `_and_` in submodule name is a pre-existing route contract; `37` business files represent one cohesive read-only P&L comparison flow; live backend/RBAC/Playwright/7-viewport checks remain `DEFERRED_TO_HOST_RUNTIME`.

### Unit 15 Deep Parity Audit & Fixes (2026-12-29)
- **Fixed `ISSUE-038` / `FCR-118` currency propagation across all 4 components:** added optional `currency`, `revenueMinor`, `expensesMinor`, `netProfitMinor` to `BranchPnlRecord` and `currency` to `BranchPnlAggregates` (`AdminFinanceBranchProfitAndLossTypes.ts`); derived uniform ISO-4217 currency in `useAdminFinanceBranchProfitAndLossLogic.ts` (never hardcoded `'INR'` fallback for empty/mixed currencies); replaced all `17` `undefined` currency args across `KPIs.tsx`, `Table.tsx`, `Charts.tsx`, and `RowBreakdown.tsx`; updated `MOCK_ADMIN_BRANCH_PNL` with `currency: 'INR'` + `*Minor` mirrors and made `MOCK_ADMIN_BRANCH_PNL_BY_PERIOD` compute `netProfit = revenue - expenses`.
- **Fixed sticky table z-index layering (`Table.tsx`):** corner header `th` `z-20 -> z-10`, body sticky `td` dropped `z-10`.
- **Fixed duplicate JSON key in EN/HI locales:** merged duplicate `finance.AdminFinancePnlKPIs` objects so `marginSuffix` is no longer overwritten by `auto_filterBy` (caught via live Playwright check).
- **Regression test:** added `tests/components/AdminFinancePnlCurrencyAndSticky.test.tsx`.
- **Verified URL & IDs:** `ADMIN_FINANCE_PNL_API.list` is already canonical `/api/v1/admin/finance/branch-pnl` (`FCR-117` resolved); `MOCK_ADMIN_BRANCH_PNL[].branchId` uses RFC UUIDv4 (`FCR-119` resolved).
- **Remaining honest notes:** CSV export (`CsvExport.ts`) exports raw numeric fields matching existing `CsvExport.test.ts` precision contract; live backend/Redis/auth roundtrip remains `DEFERRED_TO_HOST_RUNTIME`.
