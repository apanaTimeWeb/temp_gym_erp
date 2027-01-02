---
feature: "admin_finance_expenses"
owner_role: "admin"
module_version: 2
api_contract_source: "web-zip-extraction"
last_verified_date: "2027-01-02"
last_verified_commit: "host-unavailable"
documentation_status: "current"
portability_score: "NOT_VERIFIED"
---

# Admin Expenses — Autonomous Submodule Specification


> **Canonical-only frontend routing:** this module supports only its canonical route(s) in the role map. Retired frontend path aliases, catch-all dispatchers, duplicate route trees, and compatibility redirects are removed. Former frontend paths do not redirect. Domain-root `page.tsx` retains only the architecture-required redirect to its default canonical leaf. Backend API URL literals and verified request/response contracts are unchanged.


> Derived from the supplied Admin role module source and the approved V2.11 decomposition plan. External API/host contracts are not inferred.

## 1. Scope and Non-Scope

**Owning capability:** Expenses within the Admin Finance domain. This leaf is a direct child of `admin_finance/` and is the autonomous route for the `expenses` workflow.

**In scope:** this leaf’s route entry, workflow component(s), locally copied hooks/API/types/schemas, mock scenario and tests described in the source inventory. **Out of scope:** sibling leaf business code, host-global infrastructure, and unverified backend behavior.

## 2. Screen Inventory

- Route: `/frontend_admin/admin_finance/finance_expenses`.
- Main capability: `Expenses`.
- Primary view source: `components/expenses_table/AdminFinanceExpensesExpensesTable.tsx` (derived from the pre-split module source).
- Loading/error/not-found route entries remain co-located.

## 3. Navigation Contract
- **Canonical route:** `/frontend_admin/admin_finance/finance_expenses`.
- **Owning domain:** `admin_finance/`; this leaf is exposed by its domain's secondary navigation.
- **Routing rule:** this leaf has no compatibility alias or legacy redirect. The parent domain root retains only its architecture-required default redirect to its first canonical leaf.
## 4. API Contract

- `expenses` — `ADMIN_FINANCE_EXPENSES_API.expenses` (`/admin/finance/payments/fetchExpenses`)
- `summary` — `ADMIN_FINANCE_EXPENSES_API.summary` (`/admin/finance/summary`)
- `config/admin_finance_expenses.url_config.ts` exports strictly `ADMIN_FINANCE_EXPENSES_ROUTES` and `ADMIN_FINANCE_EXPENSES_API`.

## 5. Query Key Registry

Query keys use `ADMIN_FINANCE_QUERY_KEYS.scopedKey(tenantScope, ...)` with `{ tenantId, userId }` from `usePermissions()`, plus `placeholderData: (prev) => prev`. Removed inactive sibling `payments` queries.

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

Cache invalidation/query-key behavior is scoped by `{ tenantId, userId }` via `ADMIN_FINANCE_QUERY_KEYS.scopedKey`. Read-only expenses and summary queries use `placeholderData` to avoid pagination flicker.

## 15. Migration and Rollback

No database or backend-schema migration is owned by this frontend leaf. Keep changes confined to the verified Finance Expenses route, UI state, and typed frontend request/response boundary. Roll back a frontend-only change by reverting its versioned source patch; any host rewrite or server-side change requires a separate rollback in the host repository.

## 16. Test Coverage Map

Co-located test sources verified in this leaf:
- `tests/AdminFinanceExpensesDateRangeUtils.test.ts`
- `tests/api/AdminFinanceExpensesFeatureUrlContract.test.ts`
- `tests/hooks/useAdminFinanceExpensesLogic.test.ts`
- `tests/utils/AdminFinanceExpensesNormalizePage.test.ts` (RBG12, hostile URL boundary values)
- `tests/components/AdminFinanceExpensesPagination.test.tsx` (RBG12, accessible clamped pagination)
- `tests/components/AdminFinanceExpensesSearchableDropdownAccessibility.test.tsx` (RBG12, selected label and focus)
- `tests/utils/AdminFinanceExpensesApiResponse.test.ts`
- `tests/utils/AdminFinanceExpensesFormatters.test.ts`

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

## RBG12 — URL and Accessibility Repair Verification (2026-11-01)

- **Source-backed repair:** Expenses URL `expensePage` and generic `page` are normalized to positive safe integers using `utils/AdminFinanceExpensesNormalizePage.ts`; invalid categories fall back to `All` rather than entering query keys or backend filters. This is client-side input validation, not a server authorization control.
- **Isolated dropdown:** the selected value is in the accessible trigger name; keyboard active options scroll into view; selecting returns focus to the trigger. The feature-local dropdown is retained for standalone portability.
- **Disabled queries:** Payments remains disabled in this Expenses leaf and does not contribute to aggregate error state or retry behavior. Tests were corrected to reflect this existing contract.
- **Host verification:** Added Vitest/RTL sources are not claimed executed until the host dependencies are available. No backend endpoint, currency identity, role authorization or sibling module is changed.

### RBG 28–30 route error safety correction
- Forbidden-page selection now uses the explicit numeric `error.status === 403` signal only. Error-message text containing `403` does not establish authorization status.
- The forbidden destination link has a minimum 44px hit area (`min-h-11`), preserving the existing navigation URL and approved semantic theme tokens. Backend enforcement remains authoritative and requires host verification.


## RBG35 — Member path parameter boundary

The existing `paymentsByMember(memberId)` URL builder now percent-encodes `memberId` as one path segment. No backend endpoint shape, authority, authenticated scope, or response field was added or inferred. The feature-local URL contract test exercises `/`, `?`, `#`, `%`, and an ordinary ID. Runtime API and authorization verification remain `DEFERRED_TO_HOST_RUNTIME`.


### RBG 62 — source-verified repair
Display errors use existing localized generic finance message instead of raw server exceptions; query status and refetch stay intact. URL page/expensePage and setter inputs require finite positive safe integers. Invalid expense categories fall back to All. Backend contracts unchanged; production integration unverified.


### RBG 63 — source-verified repair
MSW pagination now normalizes untrusted page and limit inputs to positive safe integers; missing values keep existing endpoint defaults, while malformed decimals/exponents/Infinity and unsafe numbers fall back without changing production endpoint URLs or fixture contracts. Integration and real MSW/Vitest test execution pending.

### Unit 16 Source Audit & Hardening (v2 — 2026-12-22)
- Executable business source files: `38` (was `35` + new `AdminFinanceExpensesMain.tsx`, `AdminFinanceExpensesSafeError.ts`, and `AdminFinanceExpensesSectionErrorBoundary.tsx`). All files obey hard line ceilings (`components <= 300`, `hooks <= 150`, `utils <= 120`, `schemas/types/api <= 200`).
- Extracted thin Server Component `page.tsx` with localized `generateMetadata()` and `components/main_view/AdminFinanceExpensesMain.tsx` wrapping KPIs, RevenueByMethod, and ExpensesTable inside `AdminFinanceExpensesSectionErrorBoundary`.
- Fixed cross-tenant `placeholderData` leak on both `summaryQuery` and `expensesQuery` via `isSameExpensesTenantScope`, memoized `tenantScope`, and routed errors through `AdminFinanceExpensesSafeError.ts` (safe 4xx plain-text passthrough, 5xx/raw JS/SQL/HTML masking).
- Upgraded `AdminFinanceExpensesSearchableDropdown.tsx` to `createPortal(..., document.body)` at `fixed z-40` with viewport clamping, auto-flip, capture scroll/resize sync, trigger+portal outside-click check, focus restore, removed dead `animate-in`/`fade-in`/`zoom-in-95` classes, and switched to standalone `admin_finance_expenses.searchableDropdown.*` keys.
- Hardened `AdminFinanceExpensesExpensesTable.tsx` (`thead z-10`, sticky corner `th z-20`, `min-w-200`, removed redundant `overflow-x-auto`, and `isSafeReceiptUrl` protocol allowlist guarding receipt links against `javascript:` URLs).
- Upgraded `loading.tsx` (`role="status" aria-live="polite" aria-busy="true"` + `sr-only`), `error.tsx` (numeric `status`/`statusCode === StatusCodes.FORBIDDEN`), `AdminFinanceExpensesNotFound.tsx` (standalone keys + `h3 -> h2`), `contracts/host-stubs.d.ts` (1:1 parity with `src/lib/api.ts` and `src/lib/display_value.ts`), and `mocks/scenarios/admin_finance_expenses.scenarios.ts` (`EMPTY` UUIDv4 `requestId`, mandatory `error` field).
- Honest remaining gaps (`⚠️`): `FINANCE_DEFAULT_CURRENCY_CODE = 'INR'` hardcoded default (pending DTO currency field / `ISSUE-038`), pre-split `/admin/finance/payments/fetchExpenses` endpoint ownership unverified without backend repo, `38` business files represent one cohesive read-only expenses view, and live backend/RBAC/Playwright/7-viewport checks remain `DEFERRED_TO_HOST_RUNTIME`.

### Unit 16 Deep Parity Audit & Fixes (2026-12-29)
- **Fixed P0 Zod crash on live BE DTO (`Schemas.ts` + `api.ts` + `Types.ts`):** BE emits numeric `amountMinor`/`taxAmountMinor` while FE schema required `z.string()`, which would reject live `/api/v1/admin/finance/expenses/fetchExpenses` responses. Updated schema to accept `z.union([z.string(), z.number().int().nonnegative()]).optional()` and preserved top-level `currency`, `totalAmountMinor`, `approvedTotalAmountMinor`, `hasMixedCurrencies`.
- **Fixed P0 category enum parity (`FCR-050`):** hook now sends uppercase `category` matching BE `ExpenseCategoryFilter` (accepts URL category case-insensitively), and `ExpensesTable.tsx` normalizes uppercase BE categories (`RENT`, `MARKETING`, etc.) so badges/labels never collapse to `Other`.
- **Fixed Expense currency & Rule 118 status badges (`ExpensesTable.tsx`):** replaced hardcoded `FINANCE_DEFAULT_CURRENCY_CODE` with `expense.currency` and `expensesCurrency`; mapped `APPROVED`/`PAID` → `success`, `REJECTED` → `danger`, `DRAFT` → neutral, `PENDING` → `warning`.
- **Fixed sticky table z-index layering (`ExpensesTable.tsx`):** corner header `th` `z-20 -> z-10`, skeleton/body sticky `td` dropped `z-10`.
- **Updated mocks & added regression test:** aligned `MOCK_ADMIN_EXPENSES` + `MockHandlers.ts` with uppercase category, `currency: 'INR'`, `status`, and `*Minor` totals; added `tests/components/AdminFinanceExpensesParityAndSticky.test.tsx`.
- **Remaining honest cross-unit debt (`⚠️`):** `ADMIN_FINANCE_EXPENSES_API.summary` (`/api/v1/admin/finance/summary`) belongs to `admin-finance/finance-summary` (Unit 27); `KPIs.tsx` & `RevenueByMethod.tsx` still depend on `FINANCE_DEFAULT_CURRENCY_CODE` until `finance-summary` parity audit. Live backend/Redis/auth roundtrip remains `DEFERRED_TO_HOST_RUNTIME`.

### Audit & Deep Business-Logic Parity Repair (2027-01-02)
- Fixed **P0 live `409 Conflict` bug**: extracted `AdminFinanceExpensesStatusActions.tsx` showing Approve/Reject buttons strictly for `status === 'PENDING'` (matching backend `DECIDABLE_EXPENSE_STATUSES = Set(['PENDING'])`; `DRAFT` expenses cannot be approved/rejected directly).
- Removed direct `@/lib/api` import from `ExpensesTable.tsx`; centralized `decideExpense()` + `expenseDecisionSchema` in `api/admin_finance_expenses_api.ts`, and added dot-only ID segment guard to `url_config.ts` `approve`/`reject` builders.
- Fixed **P0 retry-unsafe `Idempotency-Key`** by storing UUIDv4 intent keys in `useRef<Map<string, string>>` keyed by `${expenseId}:${action}` (reused on retry, cleared on success).
- Fixed **P0 raw `err.message` leak** by routing errors through `getSafeAdminFinanceExpensesErrorMessage()`.
- Fixed **7-cell loading skeleton mismatch** (`ExpensesTable.tsx` now ≤ 300 lines), replaced `<IndianRupee />` in `KPIs.tsx` with `<Wallet />`, added `motion-reduce:hidden` spinner fallback, and localized all approve/reject strings into `admin_finance_expenses_{en,hi}.json`.
- Fixed 2 pre-existing failing tests (`AdminFinanceExpensesParityAndSticky.test.tsx` missing `QueryClientProvider` + added `DRAFT` vs `PENDING` button regression; `AdminFinanceExpensesFeatureUrlContract.test.ts` updated for `approve`/`reject` builders).
- Added accessible module-local `AdminFinanceExpensesConfirmDialog.tsx` (`role="dialog"`, `z-30`, Escape close, EN/HI keys, `motion-reduce:hidden`) gating Approve/Reject actions before mutating.
