---
feature: "admin_finance_payments"
owner_role: "admin"
module_version: 2
api_contract_source: "web-zip-extraction"
last_verified_date: "2027-01-02"
last_verified_commit: "host-unavailable"
documentation_status: "current"
portability_score: "NOT_VERIFIED"
---

# Admin Payments — Autonomous Submodule Specification


> **Canonical-only frontend routing:** this module supports only its canonical route(s) in the role map. Retired frontend path aliases, catch-all dispatchers, duplicate route trees, and compatibility redirects are removed. Former frontend paths do not redirect. Domain-root `page.tsx` retains only the architecture-required redirect to its default canonical leaf. Backend API URL literals and verified request/response contracts are unchanged.


> Derived from the supplied Admin role module source and the approved V2.11 decomposition plan. External API/host contracts are not inferred.

## 1. Scope and Non-Scope

**Owning capability:** Payments within the Admin Finance domain. This leaf is a direct child of `admin_finance/` and is the autonomous route for the `payments` workflow.

**In scope:** this leaf’s route entry, workflow component(s), locally copied hooks/API/types/schemas, mock scenario and tests described in the source inventory. **Out of scope:** sibling leaf business code, host-global infrastructure, and unverified backend behavior.

## 2. Screen Inventory

- Route: `/frontend_admin/admin_finance/finance_payments`.
- Main capability: `Payments`.
- Primary view source: `components/payments_table/AdminFinancePaymentsPaymentsTable.tsx` (derived from the pre-split module source).
- Loading/error/not-found route entries remain co-located.

## 3. Navigation Contract
- **Canonical route:** `/frontend_admin/admin_finance/finance_payments`.
- **Owning domain:** `admin_finance/`; this leaf is exposed by its domain's secondary navigation.
- **Routing rule:** this leaf has no compatibility alias or legacy redirect. The parent domain root retains only its architecture-required default redirect to its first canonical leaf.
## 4. API Contract

- `payments` — `ADMIN_FINANCE_PAYMENTS_API.payments` (`/admin/finance/payments/fetchPayments`)
- `paymentsBase` — `ADMIN_FINANCE_PAYMENTS_API.paymentsBase` (`/admin/finance/payments`)
- `summary` — `ADMIN_FINANCE_PAYMENTS_API.summary` (`/admin/finance/summary`)
- `paymentsByMember` — `ADMIN_FINANCE_PAYMENTS_API.paymentsByMember(memberId)` (`/admin/finance/payments/member/{memberId}`)
- `config/admin_finance_payments.url_config.ts` exports strictly `ADMIN_FINANCE_PAYMENTS_ROUTES` and `ADMIN_FINANCE_PAYMENTS_API`.

## 5. Query Key Registry

Query keys use `ADMIN_FINANCE_QUERY_KEYS.scopedKey(tenantScope, ...)` with `{ tenantId, userId }` from `usePermissions()`, plus `placeholderData: (prev) => prev`. Removed inactive sibling `expenses` queries.

## 6. Mutation Inventory

Mutation methods and their payloads are copied from the source module only where imported by this workflow. No endpoint, HTTP method, request parameter, response field, or business invariant is added by this decomposition. State-changing calls must keep the existing UUIDv4 `Idempotency-Key` flow.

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

Cache invalidation/query-key behavior is scoped by `{ tenantId, userId }` via `ADMIN_FINANCE_QUERY_KEYS.scopedKey`. Read-only payments and summary queries use `placeholderData` to avoid pagination flicker.

## 15. Migration and Rollback

No database or backend-schema migration is owned by this frontend leaf. Keep changes confined to the verified Finance Payments route, UI state, and typed frontend request/response boundary. Roll back a frontend-only change by reverting its versioned source patch; any host rewrite or server-side change requires a separate rollback in the host repository.

## 16. Test Coverage Map

Co-located test sources verified in this leaf:
- `tests/AdminFinancePaymentsDateRangeUtils.test.ts`
- `tests/api/AdminFinancePaymentsFeatureUrlContract.test.ts`
- `tests/hooks/useAdminFinancePaymentsLogic.test.ts`
- `tests/utils/AdminFinancePaymentsApiResponse.test.ts`
- `tests/utils/AdminFinancePaymentsFormatters.test.ts`
- `tests/utils/AdminFinancePaymentsMaskFinancialAmount.test.ts`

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

### RBG 28–30 route error safety correction
- Forbidden-page selection now uses the explicit numeric `error.status === 403` signal only. Error-message text containing `403` does not establish authorization status.
- The forbidden destination link has a minimum 44px hit area (`min-h-11`), preserving the existing navigation URL and approved semantic theme tokens. Backend enforcement remains authoritative and requires host verification.


## RBG35 — Member path parameter boundary

The existing `paymentsByMember(memberId)` URL builder now percent-encodes `memberId` as one path segment. No backend endpoint shape, authority, authenticated scope, or response field was added or inferred. The feature-local URL contract test exercises `/`, `?`, `#`, `%`, and an ordinary ID. Runtime API and authorization verification remain `DEFERRED_TO_HOST_RUNTIME`.


### RBG 62 — source-verified repair
Display errors use existing localized generic finance message instead of raw server exceptions; query status and refetch stay intact. URL page/expensePage and setter inputs require finite positive safe integers. Invalid expense categories fall back to All. Backend contracts unchanged; production integration unverified.


### RBG 63 — source-verified repair
MSW pagination now normalizes untrusted page and limit inputs to positive safe integers; missing values keep existing endpoint defaults, while malformed decimals/exponents/Infinity and unsafe numbers fall back without changing production endpoint URLs or fixture contracts. Integration and real MSW/Vitest test execution pending.

### v2 — Audit, Fixes & Re-verification
- Extracted thin Server Component `page.tsx` (`generateMetadata()` using standalone `admin_finance_payments.metadata.*`) and client container `components/main_view/AdminFinancePaymentsMain.tsx` wrapping KPIs, RevenueByMethod, and PaymentsTable inside `AdminFinancePaymentsSectionErrorBoundary`.
- Added `isSamePaymentsTenantScope` on both `paymentsQuery` and `summaryQuery` `placeholderData` guards (checking `queryKey[2]`), memoized `tenantScope`, and added `utils/AdminFinancePaymentsSafeError.ts` (safe 4xx plain-text passthrough; 5xx/raw JS/SQL/HTML masked).
- Upgraded `AdminFinancePaymentsSearchableDropdown.tsx` to `createPortal(..., document.body)` at `fixed z-40` with viewport clamping, auto-flip, capture `scroll`/`resize` listeners, trigger+portal outside-click check, focus restoration, removal of dead `animate-in`/`fade-in`/`zoom-in-95`, and standalone `admin_finance_payments.searchableDropdown.*` keys.
- Updated `AdminFinancePaymentsPaymentsTable.tsx` sticky header stack (`thead z-10`, corner `th z-20`), added `min-w-200` on both pending and main tables, and removed redundant `overflow-x-auto`.
- Updated `loading.tsx` (`role="status"`, `aria-live="polite"`, `aria-busy="true"`, localized `sr-only` label), `error.tsx` (checks both numeric `status` and `statusCode === StatusCodes.FORBIDDEN`), `AdminFinancePaymentsNotFound.tsx` (standalone `admin_finance_payments.notFound.*` keys + `h2`), `contracts/host-stubs.d.ts` (1:1 parity with `src/lib/api.ts` and `src/lib/display_value.ts`), and `mocks/scenarios/admin_finance_payments.scenarios.ts` (UUIDv4 `EMPTY` `requestId` + mandatory `error` field on failures).
- Added standalone EN/HI `admin_finance_payments.*` locale keys with exact parity.
- **Business file count:** 45 business `.ts`/`.tsx` files excluding `tests/`, `mocks/`, `contracts/` (71 total files including tests, mocks, locales, contracts, and docs) — cohesive single Payments workflow.
- **Known open gaps (`⚠️`):** `FINANCE_DEFAULT_CURRENCY_CODE = 'INR'` hardcoded fallback (`CONTRACT_MISSING`), page-local sorting in `AdminFinancePaymentsPaymentsTable.tsx` (server-side sort contract not verified), pre-split URL literal `/admin/finance/payments/fetchPayments` pending backend confirmation, live backend/OpenAPI/RBAC/Playwright/7-viewport/Web Vitals checks deferred to host runtime.

### Unit 17 Deep Parity Audit & Fixes (2026-12-29)
- **Fixed P0 Zod crash on live BE DTO (`Schemas.ts` + `Types.ts`):** BE emits numeric `amountMinor`/`feeMinor`/`gstAmountMinor`/`discountMinor` and `null` for `invoiceNumber`/`receiptNumber`/`couponCode`/`notes`/`refundReason`, which would fail `paymentSchema` on 100% of live `/api/v1/admin/finance/payments/fetchPayments` responses. Updated numeric/string unions and nullable transforms; added `currency` and `*Minor` optional properties to `Payment`.
- **Fixed P0 method enum parity (`useAdminFinancePaymentsLogic.ts` + `MockHandlers.ts`):** mapped FE `NetBanking -> BANK_TRANSFER` and uppercased `method`/`status` before sending to BE `ValidationPipe`.
- **Fixed currency & BE badge parity (`PaymentsTable.tsx`):** replaced hardcoded `FINANCE_DEFAULT_CURRENCY_CODE` with `payment.currency`; normalized uppercase BE `method` (`CASH`, `CARD`, `UPI`, `BANK_TRANSFER`, `ONLINE_GATEWAY`, `CHEQUE`) and `status` (`COMPLETED`, `SETTLED`, `PAID`, `PENDING`, `PARTIAL`, `FAILED`, `REVERSED`, `REFUNDED`).
- **Fixed sticky table z-index layering (`PaymentsTable.tsx`):** corner header `th` `z-20 -> z-10`, skeleton/body sticky `td` dropped `z-10`.
- **Added regression test:** `tests/components/AdminFinancePaymentsParityAndSticky.test.tsx`.
- **Remaining honest cross-unit debt (`⚠️`):** `ADMIN_FINANCE_PAYMENTS_API.summary` (`/api/v1/admin/finance/summary`) belongs to `admin-finance/finance-summary` (Unit 27); `KPIs.tsx` & `RevenueByMethod.tsx` retain `FINANCE_DEFAULT_CURRENCY_CODE` until Unit 27 parity audit. Live backend/Redis/auth roundtrip remains `DEFERRED_TO_HOST_RUNTIME`.

### Audit & Deep Hardening Repair (2027-01-02)
- Centralized `options` and `refund` URL builders in `config/admin_finance_payments.url_config.ts` and moved `fetchRecordOptions`, `recordPayment`, `refundPayment` (with Zod schemas) into `api/admin_finance_payments_api.ts`; removed direct `@/lib/api` imports from `RecordModal` and `RefundModal`.
- Fixed **P0 tenant-isolation cache leak** in `RecordModal` (`optionsQuery` now uses `ADMIN_FINANCE_QUERY_KEYS.scopedKey(tenantScope, 'record-options')`).
- Fixed **P0 double-payment / double-refund risk** by storing UUIDv4 `Idempotency-Key` in `useRef<Map<string, string>>` keyed by intent (reused on retry, cleared on success).
- Fixed **P0 raw error leak** by routing `RecordModal` / `RefundModal` errors through `getSafeAdminFinancePaymentsErrorMessage()`.
- Fixed **7-cell loading skeleton mismatch** in `PaymentsTable.tsx`, extracted `AdminFinancePaymentsTableHeader.tsx` and `AdminFinancePaymentsTableStyles.ts` so `PaymentsTable.tsx` dropped from `321` → `260` lines (≤ 300 ceiling), and replaced `<IndianRupee />` in `KPIs.tsx` with `<Wallet />`.
- Localized all `RecordModal` / `RefundModal` strings into `admin_finance_payments_{en,hi}.json`, added `beforeunload` + inline discard confirmation when dirty, Escape close, `aria-invalid`/`aria-describedby`, first-invalid focus, and `motion-reduce:hidden` spinner fallback.
- Extended `tests/api/AdminFinancePaymentsFeatureUrlContract.test.ts` with `options`/`refund` path-encoding assertions.
