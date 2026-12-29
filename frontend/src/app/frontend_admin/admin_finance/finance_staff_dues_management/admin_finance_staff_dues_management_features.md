---
feature: "admin_finance_staff_dues_management"
owner_role: "admin"
module_version: 1
api_contract_source: "web-zip-extraction"
last_verified_date: "2026-12-29"
last_verified_commit: "host-unavailable"
documentation_status: "current"
portability_score: "NOT_VERIFIED"
---

# Admin Dues — Autonomous Submodule Specification


> **Canonical-only frontend routing:** this module supports only its canonical route(s) in the role map. Retired frontend path aliases, catch-all dispatchers, duplicate route trees, and compatibility redirects are removed. Former frontend paths do not redirect. Domain-root `page.tsx` retains only the architecture-required redirect to its default canonical leaf. Backend API URL literals and verified request/response contracts are unchanged.


> Derived from the supplied Admin role module source and the approved V2.11 decomposition plan. External API/host contracts are not inferred.

## 1. Scope and Non-Scope

**Owning capability:** Staff Dues within the Admin Finance domain. This leaf is a direct child of `admin_finance/` and owns the `staff dues` workflow.

**In scope:** this leaf’s route entry, workflow component(s), locally copied hooks/API/types/schemas, mock scenario and tests described in the source inventory. **Out of scope:** sibling leaf business code, host-global infrastructure, and unverified backend behavior.

## 2. Screen Inventory

- Route: `/frontend_admin/admin_finance/finance_staff_dues_management`.
- Main capability: `Dues`.
- Primary view source: `components/due_table/AdminFinanceStaffDuesManagementDueTable.tsx`.
- Loading/error/not-found route entries remain co-located.

## 3. Navigation Contract
- **Canonical route:** `/frontend_admin/admin_finance/finance_staff_dues_management`.
- **Owning domain:** `admin_finance/`; this leaf is exposed by its domain's secondary navigation.
- **Routing rule:** this leaf has no compatibility alias or legacy redirect. The parent domain root retains only its architecture-required default redirect to its first canonical leaf.
## 4. API Contract

- `staffBase` — `/admin/hr/staff` (read-only selection context).
- `summary` — `/admin/hr/summary`.
- `duesPay` — `/admin/hr/dues/pay`.

The API client exposes only operations consumed by this Finance leaf. Existing backend endpoint literals, HTTP methods and request bodies remain source-derived; external behavior not documented in supplied contracts is not inferred.

## 5. Query Key Registry

Query keys remain module-prefixed and are defined in this leaf’s `constants/` category. Only the scoped workflow query is enabled by this leaf-local logic; shared summary/current-context queries are explicitly called out in the implementation. Verify exact keys from the listed `*QueryKeys.ts` file.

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

Cache invalidation/query-key behavior is retained from the source module’s hook and mutation implementations. Any behavior not statically traceable is `NOT_VERIFIED` rather than inferred.

## 15. Migration and Rollback

- **Migration scope:** This is a frontend feature contract. The supplied source does not establish a database/schema migration or a backend deployment migration for this leaf; do not infer or apply one from this document.
- **Forward change procedure:** Keep changes within this leaf's existing route, API-client, schema/type, hook, UI, locale, mock, and test ownership boundaries. Preserve the canonical URL configuration and all verified request/response behavior. Update source-derived inventory and regression coverage together when ownership changes.
- **Rollback procedure:** Revert the coordinated leaf-owned frontend changes as one unit, including related locale and test updates. Do not restore retired route aliases, stale imports, or undocumented backend contracts as part of rollback.
- **Verification gate:** Resolve leaf-local imports and physical inventory references; parse changed locale JSON and syntax-check changed TypeScript/TSX; run the host typecheck, tests, build, and route/browser checks when the host project environment is available. Those host checks are not claimed as run by this documentation repair.
- **Data safety:** No production data mutation or backend migration is authorized by this section. Any such operation requires a separately supplied, authoritative backend change plan.

## 16. Test Coverage Map

Co-located test sources verified in this leaf:
- `tests/api/AdminFinanceStaffDuesManagementFeatureUrlContract.test.ts`
- `tests/hooks/useAdminFinanceStaffDuesManagementDueAmountSync.test.ts`
- `tests/hooks/useAdminFinanceStaffDuesManagementDueForm.test.ts`
- `tests/hooks/useAdminFinanceStaffDuesManagementUnsavedChangesGuard.test.ts`
- `tests/schemas/AdminFinanceStaffDuesManagementDueFormSchema.test.ts`
- `tests/utils/AdminFinanceStaffDuesManagementApiResponse.test.ts`
- `tests/utils/AdminFinanceStaffDuesManagementFormatCurrency.test.ts`

New RBG121 regression sources (authored, not executed):
- `tests/hooks/useAdminFinanceStaffDuesManagementRapidUrlEdits.test.ts` — pending edits, navigation, and strict payroll-month input.
- `tests/hooks/AdminFinanceStaffDuesManagementPaymentIntentIdentity.test.tsx` — ambiguous retry identity and distinct submitted payment details.
- `tests/mocks/handlers/AdminFinanceStaffDuesManagementSafeMockQuery.test.ts` — staff query sort, pagination and search normalization.
- `tests/components/AdminFinanceStaffDuesManagementDueTableAccessibility.test.tsx` — translated notes error and accessible field association.
- `playwright_E2E/finance_staff_dues_rbg121.spec.ts` — host-only payment form validation smoke test.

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


## RBG39 — Remote error presentation safety
Read-query errors trigger localized generic retry guidance rather than displaying raw backend exception text in notifications or view-model fields. Query errors and retry functions remain available to the component. Do not treat this as proof of host error redaction or successful integration.


### Source repair verification note (RBG 46–48)
RBG 48: This autonomous MSW leaf generates unique ledger/payroll demonstration IDs and normalizes malformed mock page/limit values; approved backend contracts are unchanged.

### RBG 53 source correction (2026-11-01)
`components/due_table/AdminFinanceStaffDuesManagementDueTable.tsx` now uses this submodule’s own Zod marker resolver. It preserves the full seven-character `__i18n:` translation-marker boundary and leaves plain messages unmodified. The regression test is authored; full host runtime remains NOT_VERIFIED.

### RBG 57 — user-visible error privacy

Finance mutation failed-request toasts use the already-registered hr.AdminAuditRepair.requestFailed English/Hindi translation; confirmation prompts, API call shapes and mutation retries are unchanged.

Source verification is bounded to the affected frontend handlers. Backend contracts and host-runtime validation remain pending.

#### RBG 68 — strict URL page parsing
Inbound route query `page` and outbound `setCurrentPage` now share an autonomous strict positive-integer validator. Invalid text such as `2abc`, fractions and nonfinite values falls back to page 1; existing 100000 cap is preserved. No other query parameter, backend route or API payload changed.

## RBG 102 — Mock financial mutation safety

Mock-only guard rejects invalid financial mutation amounts before modifying in-memory fixture records/ledger. Numbers must be finite and genuinely numeric (not booleans or numeric strings). Payroll additionally rejects `paidAmount > amount`, negative paid balances, nonexistent staff and staff reassignment during payroll edit. Valid actions and existing client API endpoints remain unchanged. **Production backend validation, RBAC and concurrent balance enforcement remain UNVERIFIED; mock behavior is not authoritative evidence of server policy.**

### RBG121 — Finance Staff Dues source repair

- Pending URL edits merge consecutive search, branch, role and sort commands until acknowledged; browser-history URLs supersede pending local changes. Incoming month requires a nonzero canonical civil year.
- Staff query mock validates pagination (1–100), allowlisted sort fields, normalized directions and trimmed search; out-of-range pages clamp for coherent navigation metadata. Production API behavior remains unverified.
- Finance dues table imports the module-owned validation resolver and associates notes errors with their textarea. Server-response pagination recovery is bounded by a verified total and 10-row page size.
- Due-payment retry identity includes staff, entered amount, date, payment mode and notes. Identical ambiguous retries reuse a key; changed details do not. Server-side idempotency and authorization remain backend obligations and are not verified here.
- Controlled transpiled-source checks and compile-only scoped TypeScript checks passed; official Vitest/RTL/MSW, Next.js build, Playwright, WCAG and backend tests remain NOT EXECUTED.

### Sequential Audit Repair v2 (Unit 25)
- **App Router & Error Isolation:** Converted `page.tsx` to a thin Server Component with `generateMetadata()` rendering `components/AdminFinanceStaffDuesManagementMain.tsx`. Added `components/AdminFinanceStaffDuesManagementSectionErrorBoundary.tsx` wrapping both `KPIs` and `DueTable` with `role="alert"`, `h2`, retry recovery, and sanitized `logErrorToMonitoring`.
- **Safe Error & 403 Handling:** Added `utils/AdminFinanceStaffDuesManagementSafeError.ts` (`getSafeStaffDuesErrorMessage` masking 5xx/SQL/HTML/script/stack traces while preserving plain-text 4xx messages; `isForbiddenStatusError` checking numeric `status`/`statusCode === 403` only). Wired into `error.tsx` (module `'finance_staff_dues_management'`) and `useAdminFinanceStaffDuesManagementDuePaymentMutation.ts`.
- **Tenant/User-Scoped Cache Safety:** Added `userId?: string` to `AdminFinanceStaffDuesQueryTenantScope` (`queryKey[4]`) and `isSameStaffDuesTenantScope` checking `queryKey[1..4]` in `constants/AdminFinanceStaffDuesManagementQueryKeys.ts`. Guarded `placeholderData` on both `staffQuery` and `summaryQuery` in `useAdminFinanceStaffDuesManagementLogic.ts`.
- **Single-Segment i18n & Standalone Parity:** Added standalone `admin_finance_staff_dues_management` keys to EN and HI locale JSONs (315/315 keys, exact parity) and removed dotted `useTranslations(...)` namespaces in `Logic.ts` and `UnsavedChangesGuard.ts`, plus aligned `ConfirmModal`, `NotFound`, and `TableSkeleton` to standalone keys.
- **Z-index, Motion, A11y & Fail-Closed Confirm:** Upgraded `ConfirmModal` to `z-50`, replaced `h3` with `h2`, removed dead `motion-safe:animate-in motion-safe:fade-in`. Updated `NotFound` to `h2` and `DueTable` warning heading from `h4` to `h2`. Made `loading.tsx` an async SC with `role="status"`, `aria-busy="true"`, `aria-live="polite"`, and `sr-only`. Added `role="status"` to `KPIs` skeleton, `motion-reduce:hidden` to `DueTable` submit spinner, `tabular-nums` + single-pass due summary count/sum, reused `maxAmount`, and inline `role="alert"` + Retry button when `staffStatus === 'error'`. Switched `useAdminNavigationLayoutConfirm` fallback from fail-open (`true`) to fail-closed (`false`).
- **Contracts & Mocks:** Updated `contracts/host-stubs.d.ts` to 1:1 parity with `src/lib/api.ts` and `src/lib/display_value.ts` (1-arg `displayValue`). Updated `mocks/scenarios/admin_finance_staff_dues_management.scenarios.ts` to use `StatusCodes`, UUIDv4 `requestId`, and `error` on failure envelopes. Updated `ApiResponse.test.ts` to use `StatusCodes`.
- **Verification Scope:** 87 total files / 56 business `.ts`/`.tsx` files; `overLimit: []`. Backend contract verification, currency ISO source (`INR` default), cross-domain `/admin/hr/*` endpoints, and Playwright/browser runtime remain pending.

### Unit 25 Deep Integration Parity Repair (2026-12-29)
- Fixed **P0 live `400` crash on `POST /api/v1/admin/hr/dues/pay`**: `admin_finance_staff_dues_management_api.ts` now normalizes UI `paymentMode` labels (`'Bank Transfer'→'BANK_TRANSFER'`, `'Cash'→'CASH'`, `'UPI'→'UPI'`, `'Cheque'→'CHEQUE'`, `'Online Gateway'→'ONLINE_GATEWAY'`) and allowlists strictly BE `PayStaffDueDto` keys under `ValidationPipe forbidNonWhitelisted: true`.
- Fixed **P1 `ConfirmModal` z-index**: `AdminFinanceStaffDuesManagementConfirmModal.tsx` overlay changed from `z-50` to design-system `z-30`.
- Added `tests/components/AdminFinanceStaffDuesParityAndZIndex.test.tsx`.
