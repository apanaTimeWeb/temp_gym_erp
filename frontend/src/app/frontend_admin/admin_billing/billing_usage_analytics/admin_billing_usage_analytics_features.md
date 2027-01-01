---
feature: "usage_analytics"
owner_role: "admin"
module_version: 26
api_contract_source: "web-zip-extraction"
last_verified_date: "2026-12-29"
last_verified_commit: "NOT_AVAILABLE_NO_GIT_METADATA"
documentation_status: "current"
portability_score: "NOT_VERIFIED"
---

# Usage Analytics — Canonical Feature Contract


> **Canonical-only frontend routing:** this module supports only its canonical route(s) in the role map. Retired frontend path aliases, catch-all dispatchers, duplicate route trees, and compatibility redirects are removed. Former frontend paths do not redirect. Domain-root `page.tsx` retains only the architecture-required redirect to its default canonical leaf. Backend API URL literals and verified request/response contracts are unchanged.


> Admin v47 clean-break source-level re-audit (2026-10-29): canonical-only routing, route-to-leaf mapping, TypeScript-family syntax, local import resolution, module boundaries, source-level safety patterns, mutation idempotency headers, form validation mapping, and available mock/test paths were statically rechecked. This is not an integrated host typecheck, production build, executed unit test, authenticated browser test, or proof of backend contract compliance. Remaining route/API/runtime exceptions are enumerated in the current audit_evidence/ directory.

## 1. Scope and Non-Scope

The Admin Usage module gives administrators a view of current plan usage and the upgrade-request surface defined by the supplied contract. Users can review usage metrics, inspect their current-plan information, and submit an upgrade request when the supported UI allows it. The module owns the usage query/mutation flow and UI state while keeping server values in TanStack Query. It does not itself change subscription entitlement rules or invent upgrade APIs beyond the supplied contract.

**Owned artifacts:** local route entry, UI components, hooks, API clients, schemas/types, module state, mocks, tests and EN/HI locales listed in this document.

**Non-scope:** global application wiring, host `globals.css` token mapping, root Next.js rewrites, backend authorization/tenant isolation, and backend data migrations. These cannot be changed or proved from this role ZIP.

## 2. Screen Inventory

| Route / source route | Entry | Main view / evidence |
|---|---|---|
| `/frontend_admin/admin_billing/billing_usage_analytics` | `page.tsx` | canonical route from leaf URL config; main view `admin_billing/billing_usage_analytics/components/main_view/AdminBillingUsageAnalyticsMain.tsx` |

**Page lifecycle entries:** `page.tsx` present; `loading.tsx` present; `error.tsx` present; `not-found.tsx` present.

## 3. Navigation Contract

- **Canonical leaf:** `frontend_admin/admin_billing/billing_usage_analytics/`
- **URL config:** `config/admin_billing_usage_analytics.url_config.ts` (exports strictly `ADMIN_USAGE_ROUTES` and `ADMIN_USAGE_API`)
- **Canonical route from config:** `/frontend_admin/admin_billing/billing_usage_analytics`
- **Main view imported by page.tsx:** `admin_billing/billing_usage_analytics/components/main_view/AdminBillingUsageAnalyticsMain.tsx`.
- **URL literals in config:** `/frontend_admin/admin_billing/billing_usage_analytics`, `/frontend_admin/admin_billing/billing_subscriptions_overview`, `/frontend_admin/admin_dashboard/dashboard_overview`, `/admin/usage`, `/admin/usage/upgrade-request`

## 4. API Contract

**API client files:**
- `api/admin_billing_usage_analytics_api.ts`
- `utils/AdminBillingUsageAnalyticsApiResponse.ts` — leaf-local ApiResponse envelope validation and HTTP 400 field-error mapping.

**Exported API operations detected:**
- `fetchMyUsage`
- `requestUpgrade`

**Endpoint literals in the feature URL config:**
- `/admin/usage`
- `/admin/usage/upgrade-request`

**Request/response authority:** use the API client, Zod schemas, TypeScript DTOs and local MSW handlers together. The host API transport implementation is absent; no response envelope, Blob handling, or auth behavior beyond local source evidence is certified here.

## 5. Query Key Registry

**Query key files:**
- `constants/AdminBillingUsageAnalyticsQueryKeys.ts`

**Named keys/properties detected:**
- `ADMIN_USAGE_QUERY_KEYS` (`all`, `lists`, `list`, `details`, `detail`, `key`, `scopedKey` with `AdminUsageQueryTenantScope` `{ tenantId, userId }` sourced from `usePermissions()`)

## 6. Mutation Inventory

**Mutation hooks:**
- `hooks/useAdminBillingUsageAnalyticsMutations.ts`

**Mutation operations detected in hook identifiers:**
- `useAdminUsageMutations` (`upgradeMutation` with UUIDv4 `Idempotency-Key` and Zod `safeParse` validation, invalidating tenant-scoped `ADMIN_USAGE_QUERY_KEYS.scopedKey(tenantScope, 'current')`)

## 7. Permissions and Role Rules

- **Role container:** `frontend_admin/` → Admin role surface.
- **Frontend permission evidence:** `usePermissions()` is wired in `useAdminBillingUsageAnalyticsAlert.ts`, `useAdminBillingUsageAnalyticsLogic.ts`, and `useAdminBillingUsageAnalyticsMutations.ts` to derive `tenantId`/`userId` query-key tenant scope (`scopedKey`) and cache invalidation; backend authorization remains the security boundary.
- **Destructive/financial UI:** must remain behind the module’s documented confirmation/permission flow; backend authorization is not evaluated in this role-only audit.
- **Sensitive data:** list/detail masking behavior must remain feature-owned; no role-independent global business masking layer is introduced.

Role and tenant authorization must be enforced by the backend; frontend visibility is not a security boundary. Do not broaden privileges when repairing UI controls.

## 8. State Ownership

**Local state and data-flow hooks:**
- `hooks/useAdminBillingUsageAnalyticsLogic.ts`
- `hooks/useAdminBillingUsageAnalyticsMutations.ts`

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
- `schemas/AdminBillingUsageAnalyticsSchemas.ts`
- `schemas/AdminBillingUsageAnalyticsUpgradeSchemas.ts`

## 11. Accessibility Requirements

Static source inventory for this leaf: **5** `aria-*` attributes, **0** visible `<label>` elements and **4** status/alert roles were detected. A source count does not prove WCAG conformance.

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
- `ADMIN_USAGE_QUERY_KEYS.key() `

**Query key files:** `constants/AdminBillingUsageAnalyticsQueryKeys.ts`.

Mutations should invalidate only the query families affected by their real API changes. Avoid broad unrelated invalidation and avoid optimistic state changes without rollback handling.

## 15. Migration and Rollback

No database migration or backend schema migration is owned in this frontend leaf. Route changes must preserve the current URL config and be recorded in the role route-preservation matrix. Rollback for frontend-only changes is the versioned source patch plus restoration of the prior module route entry; host rewrites must be rolled back separately in the host repository because they are not included here.

## 16. Test Coverage Map

Co-located test sources verified in this leaf:
- `tests/AdminBillingUsageAnalyticsMain.test.tsx`
- `tests/components/AdminBillingUsageAnalyticsSectionErrorBoundary.test.tsx`
- `tests/hooks/useAdminBillingUsageAnalyticsAlert.test.ts`
- `tests/hooks/useAdminBillingUsageAnalyticsLogic.test.tsx`
- `tests/hooks/useAdminBillingUsageAnalyticsMutations.test.tsx`
- `tests/scenarios/AdminBillingUsageAnalyticsScenarios.test.ts`
- `tests/schemas/AdminBillingUsageAnalyticsSchemas.test.ts`
- `tests/utils/AdminBillingUsageAnalyticsApiResponse.test.ts`
- `tests/utils/AdminBillingUsageAnalyticsFormatCurrency.test.ts`
- `tests/utils/AdminBillingUsageAnalyticsFormatters.test.ts`
- `tests/utils/AdminBillingUsageAnalyticsSharedConstants.test.ts`

Test execution requires the host package manifest, installed test runner/dependencies, and authenticated runtime. Integrated execution is `DEFERRED_TO_HOST_RUNTIME` for this isolated role ZIP.

## 17. Architecture Exceptions

- No `architecture-exception:` source annotation was detected in this leaf.

Any exception must include rule ID, reason, affected files, risk, compensating control, review/expiry date and approver where required. The absence of an annotation does not establish that no undocumented deviation exists.

## 18. Known Contract Gaps

- `No feature-specific contract blocker was confirmed for this leaf in the supplied source review; host API envelope and auth/RBAC behavior still require host verification.`

Additional host limits applying to all modules: host `package.json`, `tsconfig`, Next.js rewrite config, `globals.css`, API transport, live service and authenticated browser state are absent. Relevant items remain `DEFERRED_TO_HOST_RUNTIME`, `OUTSIDE_SUPPLIED_SCOPE`, or `BLOCKED_BY_SUPPLIED_CONTRACT` rather than PASS.

## 19. Rule Compliance Checklist

| # | Verification item | Status | Evidence / limitation |
|---:|---|---|---|
| 01 | Autonomous feature leaf has a page entry | `PASS` | page.tsx |
| 02 | Feature-local documentation trio exists | `PASS` | `admin_billing_usage_analytics_features.md`, `admin_billing_usage_analytics_forbidden.md`, `admin_billing_usage_analytics_theme_contract.md` present in this leaf; physical existence only, content compliance not implied |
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
| 16 | Accessible attributes are present in UI source | `PASS` | 5 aria attributes; 0 labels |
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

**Primary route:** the source route listed in Section 2. **Module path:** `frontend_admin/admin_billing/usage_analytics/`.

**Tests:** in a complete host checkout, run the repository's approved test command scoped to this leaf, for example `npm run test -- frontend_admin/admin_billing/usage_analytics/tests`. This archive has no root `package.json` or test-runner config, so the command cannot be run here and is not represented as passing.

**Mocks:** fixtures and handlers listed below provide the current source-owned mock boundary:
- `mocks/fixtures/AdminBillingUsageAnalyticsMockFixtures.ts`
- `mocks/handlers/AdminBillingUsageAnalyticsMockHandlers.ts`
- `mocks/scenarios/admin_billing_usage_analytics.scenarios.ts`

**Scenario support source:**
- `mocks/scenarios/admin_billing_usage_analytics.scenarios.ts`

Active scenarios use the feature-owned handler arrays. The scenario helper can inject `SERVER_500`, a 15-second `TIMEOUT`, or `UNAUTHORIZED` failure envelopes against a caller-supplied verified route. `EMPTY` requires a caller-supplied response payload that matches the endpoint's real schema; the helper never guesses this shape. Contract-blocked modules retain their blocked disposition rather than creating fake endpoints. Scenario test sources are present, but test execution is `DEFERRED_TO_HOST_RUNTIME` because host dependencies and scripts are absent. Test credentials are not embedded in this ZIP; use host-approved non-production test identities only.

## 21. Module Portability & Host Integration Guide

1. **Copy the leaf** `frontend_admin/admin_billing/usage_analytics/` without sibling business modules.
3. **Provide verified host infrastructure** for `@/lib/api`, logging, auth/session, socket clients, global zero-business UI primitives, theme tokens and localization. Only use dependencies actually imported by this leaf.
4. **Run validation** using host `tsc --noEmit`, lint, module unit tests/MSW, production build and Playwright E2E. None of these host-dependent commands is claimed to pass from this isolated archive.

### Approved External Dependencies

**Host/application infrastructure imports found in this leaf:**
- `@/app/frontend_admin/admin_navigation/components/AdminNavigationLayoutErrorFallback`
- `@/app/frontend_admin/admin_navigation/components/feedback/AdminNavigationLayoutBackendMessage`
- `@/app/frontend_admin/admin_navigation/components/progress_bar/AdminNavigationLayoutProgressBar`
- `@/app/frontend_admin/admin_navigation/components/shell/AdminNavigationLayoutNotFound`
- `@/app/frontend_admin/admin_navigation/hooks/useAdminNavigationLayoutConfirm`
- `@/app/frontend_admin/admin_navigation/state/useAdminNavigationLayoutToastStore`
- `@/app/frontend_admin/admin_navigation/utils/AdminNavigationLayoutIdempotencyIntentStore`
- `@/lib/api`

**Potential business-module imports outside this leaf:**
- No cross-feature business import specifiers were detected by the literal import scan; this does not replace host ESLint boundary execution.

`contracts/host-stubs.d.ts`, `tests/harness/bootstrap.ts`, a provider harness, and a module-owned scenario registry are included where an API contract exists. The host stub is an isolated-zip fallback and MUST be excluded from the full host TypeScript compilation so it cannot shadow or merge with real host contracts. Host runtime and strict semantic compilation remain unverified.

## 22. Deliverables & Version History

| Version | Date | Revision | Evidence / status |
|---|---|---|---|
| v34-audit | 2026-10-27 | Replaced unresolved documentation template expressions with source-derived import inventories; completed deeper static rule and repair evidence review. | Source-level review only; portability score **NOT_VERIFIED** until host compile/test/browser checks and all eight portability gates pass. |

**Portability score:** `NOT_VERIFIED` (not 8/8). The eight gates—ZIP self-sufficiency, zero cross-module imports, complete mutable mock scenarios, standalone harness, token integrity, all three async states, mutation safety, and responsive viewport coverage—must each be independently evidenced before an 8/8 claim is valid.

### RBG 50 — Usage Analytics mock isolation and error privacy
- Upgrade-request mock IDs use UUID identity. The module-owned `resetAdminUsageMockState()` clears local idempotency replay state, latest request and error scenario; the standalone harness calls it during reset. Existing route/mutation schema and backend API paths remain unchanged.
- User-facing failed queries/upgrades show existing localized load guidance or new EN/HI `upgradeError` guidance instead of untrusted backend exception text. Confirmed success feedback remains unchanged.
- Tests: `tests/mocks/AdminBillingUsageAnalyticsUpgradeState.test.ts` plus existing usage hook tests. Full React/Vitest and authenticated integration are `DEFERRED_TO_HOST_RUNTIME`.

## Unit 09 Source Audit & Repair (2026-12-21, v25)
- **Business source file count (Rule 11c):** **42** counted `.ts`/`.tsx` files after fixes (**39** pre-edit + **3** new: `SafeError.ts`, `SectionErrorBoundary.tsx`, `ToastViewport.tsx`; excluding `page/loading/error/not-found`, `config/`, `contracts/`, `locales/`, `mocks/`, `tests/`). Single cohesive workflow (**Usage Analytics & Upgrade Request**); count is elevated by copied shell helpers/types.
- **Confirmed source defects fixed:**
  - Added module-local `AdminBillingUsageAnalyticsToastViewport.tsx` (`z-50`, exhaustive `AdminToastType` styling, 44x44px dismiss, auto-dismiss 4s) so upgrade success/error toasts are visible standalone and in-app.
  - Added `AdminBillingUsageAnalyticsSectionErrorBoundary.tsx` isolating Alert, Metrics Grid, and Plan Comparison sections.
  - Added `AdminBillingUsageAnalyticsSafeError.ts` for safe plain-text 4xx domain message passthrough with raw `Error`/5xx/SQL masking across usage query and upgrade request errors.
  - Replaced unconditional `placeholderData: (previousData) => previousData` in `useAdminBillingUsageAnalyticsLogic.ts` and `useAdminBillingUsageAnalyticsAlert.ts` with `isSameUsageTenantScope`.
  - Fixed fail-open `useAdminNavigationLayoutConfirm()` fallback (`async () => true` -> `async () => false`).
  - Fixed `AdminBillingUsageAnalyticsConfirmModal.tsx`: `z-40` -> `z-50`, `max-h-dialog-mobile md:max-h-dialog-desktop`, `h3` -> `h2`, explicit props instead of `{...props}`, dead `animate-in`/`fade-in` removed.
  - Fixed `AdminBillingUsageAnalyticsMain.tsx`: added visible semantic `<h1>`, replaced `h-[2px]` with `h-0.5`, added `aria-live="polite" aria-busy="true"` on loading skeleton, mounted `SectionErrorBoundary` + `ToastViewport` (including error state).
  - Fixed `loading.tsx`: added `role="status" aria-live="polite" aria-busy="true"` and localized `sr-only` loading label.
  - Localized `NotFound.tsx` and `ErrorFallback.tsx` with unique standalone `admin_billing_usage_analytics.{notFound,errorFallback}` EN/HI keys (using single-segment `useTranslations('admin_billing_usage_analytics')` compatible with both real `next-intl` and `src/test/setup.ts`).
  - Aligned `contracts/host-stubs.d.ts` 1:1 with `src/lib/api.ts` and `src/lib/display_value.ts`.
  - Updated `mocks/scenarios/admin_billing_usage_analytics.scenarios.ts` with UUIDv4 `requestId` and `error` field on failure envelopes.
  - Cleaned stale `AdminNavigationLayoutBackendMessage` JSDoc reference in `useAdminBillingUsageAnalyticsLogic.ts`.
- **Remaining honest `⚠️` / host-boundary gaps:**
  - `AdminBillingUsageAnalyticsConfirmProvider.tsx:10` still imports `ConfirmContext` from `admin_navigation`.
  - Unused `AdminBillingUsageAnalyticsBackendMessage.ts` has 0 callers.
  - Full live NestJS boot/RBAC/401/403 HTTP roundtrip, `/api/v1` proxy, and Redis (`6379`) remain `DEFERRED_TO_HOST_RUNTIME`.

## Unit 09 Fresh Combined Audit & Repair (2026-12-29, v26)
- **Business source file count (Rule 11c):** **42** counted `.ts`/`.tsx` files (excluding route stubs, `config/`, `contracts/`, `locales/`, `mocks/`, `tests/`). Single cohesive workflow (**Usage Analytics & Upgrade Request**).
- **Fixed in v26:**
  - **P0 Zod live-API mismatch:** Normalized BE uppercase `planName` (`STARTER|GROWTH|PRO|ENTERPRISE`) and `status` (`PENDING`) in `schemas/AdminBillingUsageAnalyticsUpgradeSchemas.ts` so live `POST /api/v1/admin/usage/upgrade-request` `201 Created` responses do not fail Zod validation.
  - **Resolved `ISSUE-038`:** Added optional `currency` & `monthlyPriceMinor` on `AdminUsageData` and `currency` on `AdminUsagePlanCardProps`; passed `data.currency` in `Main.tsx:76` and `PlanCard.tsx:45` instead of `undefined` (which rendered `'—'` for every paid plan!).
  - **Fixed 100× money unit mismatch:** Updated `PLAN_TIERS` (`1999`/`4999`/`9999` → `199900`/`499900`/`999900`) and `MOCK_ADMIN_USAGE_DATA.monthlyPrice` (`4999` → `499900`, added `monthlyPriceMinor: '499900'`, `currency: 'INR'`).
  - Added regression test `tests/components/AdminBillingUsageAnalyticsPlanCard.test.tsx` (BE uppercase wire parsing, anti-100× INR, dynamic USD, `Custom` for `0`, `'—'` for missing currency).
