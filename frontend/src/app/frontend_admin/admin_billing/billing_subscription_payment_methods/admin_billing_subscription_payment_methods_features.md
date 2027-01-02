---
feature: "admin_billing_subscription_payment_methods"
owner_role: "admin"
module_version: 3
api_contract_source: "web-zip-extraction"
last_verified_date: "2027-01-02"
last_verified_commit: "host-unavailable"
documentation_status: "current"
portability_score: "NOT_VERIFIED"
---

# Admin Payment methods — Autonomous Submodule Specification


> **Canonical-only frontend routing:** this module supports only its canonical route(s) in the role map. Retired frontend path aliases, catch-all dispatchers, duplicate route trees, and compatibility redirects are removed. Former frontend paths do not redirect. Domain-root `page.tsx` retains only the architecture-required redirect to its default canonical leaf. Backend API URL literals and verified request/response contracts are unchanged.


> Derived from the supplied Admin role module source and the approved V2.11 decomposition plan. External API/host contracts are not inferred.

## 1. Scope and Non-Scope

**Owning capability:** Payment methods within the Admin Billing domain. This leaf is a direct child of `admin_billing/` and is the autonomous route for the `payment_methods` workflow.

**In scope:** this leaf’s route entry, workflow component(s), locally copied hooks/API/types/schemas, mock scenario and tests described in the source inventory. **Out of scope:** sibling leaf business code, host-global infrastructure, and unverified backend behavior.

## 2. Screen Inventory

- Route: `/frontend_admin/admin_billing/billing_subscription_payment_methods`.
- Main capability: `Payment methods`.
- Primary view source: `components/kpis/AdminBillingSubscriptionPaymentMethodsKPIs.tsx` (derived from the pre-split module source).
- Loading/error/not-found route entries remain co-located.

## 3. Navigation Contract
- **Canonical route:** `/frontend_admin/admin_billing/billing_subscription_payment_methods`.
- **Owning domain:** `admin_billing/`; this leaf is exposed by its domain's secondary navigation.
- **Routing rule:** this leaf has no compatibility alias or legacy redirect. The parent domain root retains only its architecture-required default redirect to its first canonical leaf.
## 4. API Contract

- All routes and API endpoints are centralized in `config/admin_billing_subscription_payment_methods.url_config.ts` exporting strictly `ADMIN_SUBSCRIPTIONS_ROUTES` and `ADMIN_SUBSCRIPTIONS_API`:
  - `ADMIN_SUBSCRIPTIONS_API.paymentMethods`: `/api/v1/admin/subscriptions/fetchPaymentMethods`
  - `ADMIN_SUBSCRIPTIONS_API.addPaymentMethod`: `/api/v1/admin/subscriptions/addPaymentMethod`
  - `ADMIN_SUBSCRIPTIONS_API.setDefaultPaymentMethod`: `/api/v1/admin/subscriptions/setDefaultPaymentMethod`
  - `ADMIN_SUBSCRIPTIONS_API.removePaymentMethod`: `/api/v1/admin/subscriptions/removePaymentMethod`

## 5. Query Key Registry

Query keys remain module-prefixed and are defined in this leaf’s `constants/AdminBillingSubscriptionPaymentMethodsQueryKeys.ts` via `ADMIN_SUBSCRIPTIONS_QUERY_KEYS.scopedKey(tenantScope, ...)`. Server-state queries (`paymentMethodsQuery`, `invoicesQuery`) include `tenantId`/`userId` tenant scope from `usePermissions()` and `placeholderData` for jitter-free refetches. Only the scoped workflow query is enabled by this leaf-local logic.

## 6. Mutation Inventory

Mutation methods and their payloads use `AdminSubscriptionsApi` with UUIDv4 `Idempotency-Key` headers and Zod response validation at the `apiFetch` boundary. Destructive payment method removal (`handleRemovePaymentMethod`) requires typed confirmation (`requireTyping: true`, `confirmationPhrase: 'REMOVE'`) and blocks removal of the active default method.

## 7. Permissions and Role Rules

Permission and role checks are inherited from the source components/hooks and are not expanded by this move. If the source ZIP does not contain a permission contract for a control, that contract remains `NOT_VERIFIED`; this document does not invent a permission matrix.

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
- `tests/api/AdminBillingSubscriptionPaymentMethodsFeatureUrlContract.test.ts`
- `tests/hooks/useAdminBillingSubscriptionPaymentMethodsLogic.test.ts`
- `tests/hooks/useAdminBillingSubscriptionPaymentMethodsMutations.test.tsx`
- `tests/hooks/useAdminBillingSubscriptionPaymentMethodsQueries.test.ts`
- `tests/store/useAdminBillingSubscriptionPaymentMethodsStore.test.ts`
- `tests/utils/AdminBillingSubscriptionPaymentMethodsFormatCurrency.test.ts`
- `tests/utils/AdminBillingSubscriptionPaymentMethodsMaskPaymentIdentifier.test.ts`

RBG129 authored regression specifications (host execution NOT verified):
- `tests/feedback/AdminBillingPaymentMethodsConfirmAccessibility.rbg129.test.tsx`
- `tests/feedback/AdminBillingPaymentMethodsConfirmQueue.rbg129.test.tsx`
- `tests/logic/AdminBillingPaymentMethodsFinancialSingleFlight.rbg129.test.tsx`
- `tests/utils/AdminBillingPaymentMethodsDataSafety.rbg129.test.ts`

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


## RBG 45 — Auto-renew retry identity (2026-11-01)

The `toggleAutoRenew` UI still uses the verified host API toggle endpoint; client intent IDs distinguish enabling (`toggle-auto-renew:on`) from disabling (`toggle-auto-renew:off`). Failed same-direction retries keep the original idempotency key; success clears exactly the recorded intent. This is a client-side correction only: concurrency, backend toggle atomicity and server idempotency enforcement remain **NOT_VERIFIED** without authenticated host tests.

### RBG 56 — user-visible error privacy

4 mutation failure callbacks display only localized retry guidance, preserving existing toast identifiers, mutation payloads, success behavior, idempotency and backend API paths.

Source verification is bounded to the affected frontend handlers. Backend contracts and host-runtime validation remain pending.


### RBG 63 — source-verified repair
MSW pagination now normalizes untrusted page and limit inputs to positive safe integers; missing values keep existing endpoint defaults, while malformed decimals/exponents/Infinity and unsafe numbers fall back without changing production endpoint URLs or fixture contracts. Integration and real MSW/Vitest test execution pending.

## Unit 06 Source Audit & Repair (2026-12-21, v2)
- **Business source file count (Rule 11c):** **44** counted `.ts`/`.tsx` files (excluding `page/loading/error/not-found`, `config/`, `contracts/`, `locales/`, `mocks/`, `tests/`). Single primary operational workflow (**Subscription Payment Methods**: list masked methods, set default, typed-`REMOVE` deletion); count is elevated by pre-split subscription helpers/types retained for contract stability.
- **Confirmed source defects fixed:**
  - **P0 raw error redaction:** removed raw `paymentMethodsError.message` leak from `AdminBillingSubscriptionPaymentMethodsPaymentMethod.tsx`, routing both query and mutation messages through `utils/AdminBillingSubscriptionPaymentMethodsSafeError.ts` (safe 4xx plain text only; 5xx/SQL/raw `Error` hidden).
  - **P1 A11y fix:** replaced wrong `"Exp"` (`text_5871b8d86f`) `aria-label` on UPI payment methods with localized `upiAriaLabel` (`"UPI payment method"` / `"UPI भुगतान विधि"`).
  - Extracted `"use client"` `page.tsx` into thin Server Component `page.tsx` (`generateMetadata`) + `components/main_view/AdminBillingSubscriptionPaymentMethodsMain.tsx` mounting standalone `ConfirmProvider`, `SectionErrorBoundary`, and `ToastViewport` (`z-50`).
  - Scope-aware `placeholderData` in `hooks/useAdminBillingSubscriptionPaymentMethodsQueries.ts` (`invoicesQuery` & `paymentMethodsQuery`).
  - Fail-closed `useAdminNavigationLayoutConfirm()` fallback (`async () => false` instead of `async () => true`).
  - `loading.tsx`: added `role="status" aria-live="polite" aria-busy="true"` and localized `sr-only` loading label.
  - `StatCard`: replaced `h-[2px]` with standard `h-0.5`.
  - `ConfirmModal`: `z-50`, `max-h-dialog-mobile md:max-h-dialog-desktop`, explicit props instead of `{...props}`, dead `animate-in`/`fade-in` removed.
  - Fixed `AdminSubscriptionsMain.auto_tab*` typo in constants + added standalone `subscriptions.shared.*` EN/HI keys.
  - `contracts/host-stubs.d.ts` aligned 1:1 with `src/lib/api.ts` and `src/lib/display_value.ts`.
  - `mocks/scenarios/admin_billing_subscription_payment_methods.scenarios.ts`: UUIDv4 `requestId` on `EMPTY` and `error` field on failure envelopes.
- **Remaining honest `⚠️` / host-boundary gaps:**
  - `components/feedback/AdminBillingSubscriptionPaymentMethodsConfirmProvider.tsx` still imports `ConfirmContext` from `admin_navigation` so shared shell guards and payment methods share one confirmation queue.
  - Pre-split sibling subscription helper/fixture files remain present (not imported by active API/UI client); not deleted to respect Rule 01/03.
  - Full live NestJS boot/RBAC/401/403 HTTP roundtrip, `/api/v1` proxy, and Redis (`6379`) remain `DEFERRED_TO_HOST_RUNTIME`.

## Unit 06 Fresh Combined Audit & Repair (2026-12-29, v3)
- **Business source file count (Rule 11c):** **47** counted `.ts`/`.tsx` files (excluding route stubs, `config/`, `contracts/`, `locales/`, `mocks/`, `tests/`). Single primary operational workflow (**Subscription Payment Methods**: list masked methods, atomic set default, Type-to-Confirm `REMOVE`).
- **Fixed in v3:**
  - Upgraded pending loading state in `AdminBillingSubscriptionPaymentMethodsPaymentMethod.tsx` to accessible `motion-safe:animate-pulse` skeleton rows (`bg-skeleton-base`, `role="status"`, `aria-busy="true"`, `sr-only` label) and deduplicated `extractSafePaymentMethodErrorMessage` computation.
  - Updated `AdminBillingSubscriptionPaymentMethodsMockHandlers.ts` to use `StatusCodes.*` (`BAD_REQUEST`/`NOT_FOUND`/`CONFLICT`/`INTERNAL_SERVER_ERROR`) and validate strict `{ id }` UUID payloads matching BE `PaymentMethodIdDto` (removed `body.paymentMethodId` fallback).
  - Added regression test `tests/components/AdminBillingSubscriptionPaymentMethodsPaymentMethod.test.tsx` (uppercase `CARD`/`UPI`/`NETBANKING` Zod parsing, masked UPI idempotency, skeleton loader, active default remove guard, 5xx raw SQL error redaction).

## Audit & Deep Business-Logic Parity Repair (2027-01-02, v4)
- **AddModal ceiling, idempotency & safe error repairs (5 files):**
  - `schemas/AdminBillingSubscriptionPaymentMethodsAddSchema.ts`: extracted `addPaymentMethodFormSchema` & `AddPaymentMethodFormValues` so `AddModal.tsx` drops from `338L` below the `300L` hard component ceiling.
  - `components/payment_method/AdminBillingSubscriptionPaymentMethodsAddModal.tsx`: replaced per-click `crypto.randomUUID()` with fingerprint-scoped `idemRef` + `createAdminIdempotencyKey()`; added Escape close, `aria-invalid`/`aria-describedby` on all 6 inputs, `aria-busy`, `disabled:cursor-not-allowed`, and `motion-reduce:hidden`.
  - `components/feedback/AdminBillingSubscriptionPaymentMethodsBackendMessage.ts`: routed through `extractSafePaymentMethodErrorMessage` (zero raw `error.message` leak).
  - `tests/components/AdminBillingSubscriptionPaymentMethodsAddModal.test.tsx`: regression test verifying raw error masking & retry-safe `Idempotency-Key` reuse.
- **Count & Open Gaps:** `49` counted `.ts`/`.tsx` exec files (`>25`, pre-split helpers retained per Rule 01/03); `ConfirmContext` bridge from `admin_navigation`, live Redis (`127.0.0.1:6379` down), browser/Playwright/EN↔HI checks remain `DEFERRED_TO_HOST_RUNTIME`.
