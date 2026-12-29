---
feature: "admin_billing_subscriptions_overview"
owner_role: "admin"
module_version: 3
api_contract_source: "web-zip-extraction"
last_verified_date: "2026-12-29"
last_verified_commit: "host-unavailable"
documentation_status: "current"
portability_score: "NOT_VERIFIED"
---

# Admin Overview — Autonomous Submodule Specification


> **Canonical-only frontend routing:** this module supports only its canonical route(s) in the role map. Retired frontend path aliases, catch-all dispatchers, duplicate route trees, and compatibility redirects are removed. Former frontend paths do not redirect. Domain-root `page.tsx` retains only the architecture-required redirect to its default canonical leaf. Backend API URL literals and verified request/response contracts are unchanged.


> Derived from the supplied Admin role module source and the approved V2.11 decomposition plan. External API/host contracts are not inferred.

## 1. Scope and Non-Scope

**Owning capability:** Overview within the Admin Billing domain. This leaf is a direct child of `admin_billing/` and is the autonomous route for the `overview` workflow.

**In scope:** this leaf’s route entry, workflow component(s), locally copied hooks/API/types/schemas, mock scenario and tests described in the source inventory. **Out of scope:** sibling leaf business code, host-global infrastructure, and unverified backend behavior.

## 2. Screen Inventory

- Route: `/frontend_admin/admin_billing/billing_subscriptions_overview`.
- Main capability: `Overview`.
- Primary view source: `components/main_view/AdminBillingSubscriptionsOverviewMain.tsx` -> `components/kpis/AdminBillingSubscriptionsOverviewKPIs.tsx`.
- Loading/error/not-found route entries remain co-located.

## 3. Navigation Contract
- **Canonical route:** `/frontend_admin/admin_billing/billing_subscriptions_overview`.
- **Owning domain:** `admin_billing/`; this leaf is exposed by its domain's secondary navigation.
- **Routing rule:** this leaf has no compatibility alias or legacy redirect. The parent domain root retains only its architecture-required default redirect to its first canonical leaf.
## 4. API Contract

- `subscription` — `ADMIN_SUBSCRIPTIONS_API.subscription` (`/admin/subscriptions/fetchSubscription`)
- `kpis` — `ADMIN_SUBSCRIPTIONS_API.kpis` (`/admin/subscriptions/fetchKPIs`)
- `invoices` — `ADMIN_SUBSCRIPTIONS_API.invoices` (`/admin/subscriptions/fetchInvoices`)
- `paymentMethods` — `ADMIN_SUBSCRIPTIONS_API.paymentMethods` (`/admin/subscriptions/fetchPaymentMethods`)
- `toggleAutoRenew` — `ADMIN_SUBSCRIPTIONS_API.toggleAutoRenew` (`/admin/subscriptions/toggleAutoRenew`)

## 5. Query Key Registry

Query keys remain module-prefixed and tenant-scoped via `usePermissions()` (`tenantId`, `userId`) inside `AdminBillingSubscriptionsOverviewQueryKeys.ts`. Only the scoped workflow query is enabled by this leaf-local logic.

## 6. Mutation Inventory

Mutation methods and their payloads are copied from the source module only where imported by this workflow. No endpoint, HTTP method, request parameter, response field, or business invariant is added by this decomposition. State-changing calls must keep the existing UUIDv4 `Idempotency-Key` flow.

## 7. Permissions and Role Rules

`usePermissions()` scopes TanStack Query keys by `tenantId` and `userId`; destructive payment method removal requires typed `REMOVE` confirmation (`requireTyping: true`). Backend authorization remains server-enforced.

## 8. State Ownership

Server data is managed by TanStack Query v5 in leaf-local hooks/API code. URL-backed state remains in Next.js search parameters; transient modal/form state remains in the leaf-local Zustand store and RHF/Zod hooks where present.

## 9. Offline and Reconnect Behavior

The leaf ships local MSW handler/fixture/scenario sources. Runtime offline/reconnect behavior is only claimed where the source hooks define it; network execution is `DEFERRED_TO_HOST_RUNTIME`.

## 10. Security and PII Rules

The decomposition preserves existing masking, nullable-value display, authorization boundaries, tenant identity source, and redaction code by copying those dependency files into the leaf. Do not place business entity records in browser storage or expose client secrets.

## 11. Accessibility Requirements

Interactive controls must retain semantic labels, keyboard operation, focus-visible indicators, live pending/error states, and WCAG 2.2 AA touch-target/contrast requirements. Existing component markup is preserved except for route/workflow ownership and file-path changes.

## 12. Background Tasks

No new background job or scheduler is introduced by this split. Any asynchronous refresh remains owned by the copied query/mutation hook.

## 13. Feature Flags

No new feature flag is invented. A flag is considered present only if a concrete key and its evaluation are found in the supplied source.

## 14. Cache Invalidation

Cache invalidation/query-key behavior is retained from the source module’s hook and mutation implementations. Any behavior not statically traceable is `NOT_VERIFIED` rather than inferred.

## 15. Migration and Rollback

- **Migration scope:** This is a frontend feature contract. The supplied source does not establish a database/schema migration or a backend deployment migration for this leaf; do not infer or apply one from this document.
- **Forward change procedure:** Keep changes within this leaf's existing route, API-client, schema/type, hook, UI, locale, mock, and test ownership boundaries. Preserve the canonical URL configuration and all verified request/response behavior. Update source-derived inventory and regression coverage together when ownership changes.
- **Rollback procedure:** Revert the coordinated leaf-owned frontend changes as one unit, including related locale and test updates. Do not restore retired route aliases, stale imports, or undocumented backend contracts as part of rollback.
- **Verification gate:** Resolve leaf-local imports and physical inventory references; parse changed locale JSON and syntax-check changed TypeScript/TSX; run the host typecheck, tests, build, and route/browser checks when the host project environment is available. Those host checks are not claimed as run by this documentation repair.
- **Data safety:** No production data mutation or backend migration is authorized by this section. Any such operation requires a separately supplied, authoritative backend change plan.

## 16. Test Coverage Map

Co-located test sources verified in this leaf:
- `tests/AdminBillingSubscriptionsOverviewMain.test.tsx`
- `tests/api/AdminBillingSubscriptionsOverviewApi.test.ts`
- `tests/api/AdminBillingSubscriptionsOverviewFeatureUrlContract.test.ts`
- `tests/components/AdminBillingSubscriptionsOverviewSectionErrorBoundary.test.tsx`
- `tests/hooks/useAdminBillingSubscriptionsOverviewLogic.test.ts`
- `tests/hooks/useAdminBillingSubscriptionsOverviewMutations.test.tsx`
- `tests/hooks/useAdminBillingSubscriptionsOverviewQueries.test.ts`
- `tests/mocks/AdminBillingSubscriptionsOverviewMockPaginationSafety.test.ts`
- `tests/store/useAdminBillingSubscriptionsOverviewStore.test.ts`
- `tests/utils/AdminBillingSubscriptionsOverviewFormatCurrency.test.ts`
- `tests/utils/AdminBillingSubscriptionsOverviewFormatters.test.ts`

Test execution requires the host package manifest, installed test runner/dependencies, and authenticated runtime. Integrated execution is `DEFERRED_TO_HOST_RUNTIME` for this isolated role ZIP.

## 17. Architecture Exceptions

This leaf contains no business imports from sibling leaves. Global dependencies are limited to the approved host infrastructure and zero-business UI primitives. The role navigation shell is owned by `admin_navigation/` and is not a leaf feature dependency. The source module was split by independently navigable tab/workflow and documented endpoint families.

## 18. Known Contract Gaps

Known source conflicts and external contract gaps are recorded in `audit_evidence/ADMIN_V47_API_CONTRACT_PRESERVATION.csv`. The two flagged URL literals remain unchanged pending authoritative contract evidence; Data Export and dedicated 2FA lifecycle behavior are not invented. The host `apiFetch` implementation and public rewrite layer are outside this role ZIP, so integrated envelope and public-route behavior remain `DEFERRED_TO_HOST_RUNTIME` or `NOT_VERIFIED_IN_SCOPE`.

## 19. Rule Compliance Checklist

Evidence classifications are `VERIFIED`, `DERIVED`, `CONTRACT_MISSING`, or `NOT_VERIFIED`. No source/API claim is elevated to `VERIFIED` solely because a folder or documentation file exists.

## 20. Standalone Run, Mock & Test Harness

`contracts/host-stubs.d.ts`, `tests/harness/bootstrap.ts`, a provider harness, mutable module-owned MSW fixtures/handlers, and at least one local API route contract test are included. The host must provide the documented shared infrastructure stubs/dependencies.

## 21. Module Portability & Host Integration Guide

This module is designed for extraction into the canonical role container. Integration requires Next.js App Router, TypeScript path alias `@/*`, approved core API/logger/UI/socket/display helpers, and the package versions recorded in host configuration. Host config files are outside the supplied role ZIP.

## 22. Deliverables & Version History

Updated during Admin v45 domain-grouping and ownership reconciliation. Canonical route and file references are checked against the final physical tree; backend endpoint literals remain source-defined and any unresolved external contract is called out in the release evidence.

### RBG 58 — User-visible request error handling

All four subscription mutation failures use bilingual generic retry feedback, not untrusted backend exception text. Existing endpoint definitions, success feedback, query invalidation and idempotency behavior are unchanged. Typed validation details are not modified.


### RBG 63 — source-verified repair
MSW pagination now normalizes untrusted page and limit inputs to positive safe integers; missing values keep existing endpoint defaults, while malformed decimals/exponents/Infinity and unsafe numbers fall back without changing production endpoint URLs or fixture contracts. Integration and real MSW/Vitest test execution pending.


### RBG71 — direction-specific auto-renew intent
The verified existing `POST /admin/subscriptions/toggleAutoRenew` endpoint and request body are unchanged. A confirmed action now uses `toggle-auto-renew:on` or `toggle-auto-renew:off` based on the last loaded subscription state, keeps the same key when retrying the same direction after an error, clears exactly that intent on success or cancellation, and keeps separate leaf-local registries. Backend deduplication/atomic toggle behavior, stale-state protection and authenticated concurrency remain **NOT_VERIFIED**.

### RBG 95 — Invoice PDF URL normalization safety
- Before URL normalization, reject raw/encoded dot segments, embedded path separators, malformed escapes and control bytes. Keep valid same-origin relative invoice paths. Reject external hosts and unsafe schemes. Do not invent external CDN allowlists.
- Regression tests cover both accepted paths and encoded traversal in this leaf. Browser/host integration remains unverified.

## Unit 08 Source Audit & Repair (2026-12-21, v2)
- **Business source file count (Rule 11c):** **52** counted `.ts`/`.tsx` files after fixes (**48** pre-edit + **4** new: `SafeError.ts`, `SectionErrorBoundary.tsx`, `ToastViewport.tsx`, `Main.tsx`; excluding `page/loading/error/not-found`, `config/`, `contracts/`, `locales/`, `mocks/`, `tests/`). Single primary operational workflow (**Subscriptions Overview & Auto-Renew**); count is elevated by pre-split subscription helpers/types retained for contract stability.
- **Confirmed source defects fixed:**
  - Extracted `"use client"` `page.tsx` into thin Server Component `page.tsx` (`generateMetadata`) + `components/main_view/AdminBillingSubscriptionsOverviewMain.tsx` owning a single `useAdminSubscriptionsLogic()` instance (eliminating duplicate hook mount with `KPIs`), mounting `ConfirmProvider`, `SectionErrorBoundary`, and `ToastViewport` (`z-50`).
  - Added `utils/AdminBillingSubscriptionsOverviewSafeError.ts` for safe plain-text 4xx domain message passthrough with raw `Error`/5xx/SQL masking across queries and mutations.
  - Added normalized `tenantScope` invalidations on mutations and scope-aware `isSameTenantScope` `placeholderData` on `invoicesQuery`.
  - Fixed fail-open `useAdminNavigationLayoutConfirm()` fallback (`async () => true` -> `async () => false`).
  - Fixed `AdminBillingSubscriptionsOverviewConfirmModal.tsx`: `z-40` -> `z-50`, `max-h-dialog-mobile md:max-h-dialog-desktop`, `h3` -> `h2`, explicit props instead of `{...props}`, dead `animate-in`/`fade-in` removed.
  - Fixed `loading.tsx`: added `role="status" aria-live="polite" aria-busy="true"` and localized `sr-only` loading label.
  - Fixed `KPIs.tsx`: optional `logic` prop, `aria-live="polite" aria-busy="true"` loading region, safe error detail, and `displayValue()` for numeric KPIs preserving `0`.
  - Fixed `AdminBillingSubscriptionsOverviewConstants.ts` `AdminSubscriptionsMain.auto_tab*` typo -> `admin_subscriptions_main.auto_tab*`.
  - Fixed missing `subscriptions.admin_subscriptions_kpis.auto_{allTime,daysRemaining,vsMonthlyBilling}` EN/HI keys + added unique `admin_billing_subscriptions_overview.{notFound,sectionError,toast}` keys for standalone `NotFound`, `SectionErrorBoundary`, and `ToastViewport`.
  - Compacted `utils/AdminBillingSubscriptionsOverviewApiResponse.ts` from **121** to **<=115** lines (within 120-line utility limit).
  - Aligned `contracts/host-stubs.d.ts` 1:1 with `src/lib/api.ts` and `src/lib/display_value.ts`.
  - Updated `mocks/scenarios/admin_billing_subscriptions_overview.scenarios.ts` with UUIDv4 `requestId` and `error` field on failure envelopes.
  - Fixed relative import in `tests/mocks/AdminBillingSubscriptionsOverviewMockPaginationSafety.test.ts`.
- **Remaining honest `⚠️` / host-boundary gaps:**
  - `components/feedback/AdminBillingSubscriptionsOverviewConfirmProvider.tsx:10` still imports `ConfirmContext` from `admin_navigation` so shared shell guards and overview share one confirmation queue.
  - Pre-split sibling fixture `MOCK_INVOICES` remains exported here because host `frontend/src/lib/adminMockHandlers.ts:32` still imports it; untouched to keep edits strictly within Unit 8.
  - Full live NestJS boot/RBAC/401/403 HTTP roundtrip, `/api/v1` proxy, and Redis (`6379`) remain `DEFERRED_TO_HOST_RUNTIME`.

## Unit 08 Fresh Combined Audit & Repair (2026-12-29, v3)
- **Business source file count (Rule 11c):** **52** counted `.ts`/`.tsx` files (excluding route stubs, `config/`, `contracts/`, `locales/`, `mocks/`, `tests/`). Single primary operational workflow (**Subscriptions Overview & Auto-Renew**).
- **Fixed in v3:**
  - **Resolved `ISSUE-038`:** Added optional BE-aligned `currency` & `*Minor` fields on `CurrentSubscription` & `SubscriptionKPIData` in `Types.ts`; switched `Main.tsx` (`subscription.monthlyPrice`) and `KPIs.tsx` (`monthlySpend`, `nextBillingAmount`, `savedWithAnnual`) from `undefined` currency (which rendered `'—'` everywhere!) to `subscription.currency` / `kpis.currency`.
  - Fixed 100× MSW unit mismatch in `MOCK_CURRENT_SUBSCRIPTION` (`4999`/`49990` → `499900`/`4999000`, UTC ISO timestamps) & `MOCK_SUBSCRIPTION_KPI` (`4999`/`9998` → `499900`/`999800`), adding `currency: 'INR'` & `*Minor` strings (kept `MOCK_INVOICES` untouched due to external `adminMockHandlers.ts` import).
  - Updated `MockHandlers.ts` to use `StatusCodes.INTERNAL_SERVER_ERROR` instead of raw `500`.
  - Upgraded pending loading states in `Main.tsx` and `KPIs.tsx` to accessible `motion-safe:animate-pulse` skeleton card / 6-card grid (`bg-skeleton-base`, `role="status"`, `aria-busy="true"`, `sr-only` label).
  - Added regression test `tests/components/AdminBillingSubscriptionsOverviewKPIs.test.tsx` (fixture Zod parity, anti-100× INR, dynamic USD, `'—'` for missing currency, 6-card skeleton loader).
