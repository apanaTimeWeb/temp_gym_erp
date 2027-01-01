---
feature: "admin_finance_payroll_report"
owner_role: "admin"
module_version: 2
api_contract_source: "web-zip-extraction"
last_verified_date: "2026-12-29"
last_verified_commit: "host-unavailable"
documentation_status: "current"
portability_score: "NOT_VERIFIED"
---

# Admin Payroll — Autonomous Submodule Specification


> **Canonical-only frontend routing:** this module supports only its canonical route(s) in the role map. Retired frontend path aliases, catch-all dispatchers, duplicate route trees, and compatibility redirects are removed. Former frontend paths do not redirect. Domain-root `page.tsx` retains only the architecture-required redirect to its default canonical leaf. Backend API URL literals and verified request/response contracts are unchanged.


> Derived from the supplied Admin role module source and the approved V2.11 decomposition plan. External API/host contracts are not inferred.

## 1. Scope and Non-Scope

**Owning capability:** Finance payroll reporting within `admin_finance/finance_payroll_report/`. HR remains responsible for staff lifecycle; this leaf owns only the Finance payroll report workflow and its local API/schema/query/mock/test artifacts.

**In scope:** this leaf’s route entry, workflow component(s), locally copied hooks/API/types/schemas, mock scenario and tests described in the source inventory. **Out of scope:** sibling leaf business code, host-global infrastructure, and unverified backend behavior.

## 2. Screen Inventory

- Route: `/frontend_admin/admin_finance/finance_payroll_report`.
- Main capability: `Payroll`.
- Primary view source: `components/payroll/AdminFinancePayrollReportPayroll.tsx` (derived from the pre-split module source).
- Loading/error/not-found route entries remain co-located.

## 3. Navigation Contract
- **Canonical route:** `/frontend_admin/admin_finance/finance_payroll_report`.
- **Owning domain:** `admin_finance/`; this leaf is exposed by its domain's secondary navigation.
- **Routing rule:** this leaf has no compatibility alias or legacy redirect. The parent domain root retains only its architecture-required default redirect to its first canonical leaf.
## 4. API Contract

- Report data endpoint: `/admin/reports/payroll` (source-defined; this is the only report-data endpoint called by this leaf).
- Branch/reference endpoint: `/admin/branches/fetchBranches` (source-defined branch reference contract consumed locally).
- `/admin/reports/export` remains a source-declared URL literal, but the host binary-response/download contract is not supplied. The client must fail closed with the documented `BinaryExportContractError` instead of guessing a Blob or file-name contract.
- No other business-domain report endpoints, response DTOs, query state, fixtures or API clients are owned or imported by this leaf. `admin_reports/reports_cross_domain_overview/` is route catalog only.
## 5. Query Key Registry

The leaf-local query registry namespaces the owning report query and branch-reference query only. The report query is enabled only when its date range is valid. Branch/date filters are local screen inputs; this leaf does not import sibling business-query state.
## 6. Mutation Inventory

This is a read-only report workflow for business entities. The source-declared export action remains contract-gated because the host binary-response/download contract is absent; it must not simulate a successful file export or invent a response. No Sales/Attendance/Finance sibling mutations are imported into this leaf.
## 7. Permissions and Role Rules

Permission and role checks are inherited from the source components/hooks and are not expanded by this move. If the source ZIP does not contain a permission contract for a control, that contract remains `NOT_VERIFIED`; this document does not invent a permission matrix.

## 8. State Ownership

Server data is managed by TanStack Query v5 in leaf-local hooks/API code. URL-backed state remains in Next.js search parameters; transient modal/form state remains in the leaf-local Zustand store and RHF/Zod hooks where present.

### RBG 14 — Report Fixture Time-Filter Evidence Boundary

`mocks/fixtures/` contains aggregate report rows without individual transaction dates. Branch filtering can be verified against `gymId` but a date-range-specific mock result cannot be derived honestly from these aggregate-only fixtures. `ISSUE-132` remains `CONTRACT_MISSING` for historically accurate date-specific offline report scenarios; supplying dated fixture rows/verified date contract is necessary before claiming temporal mock fidelity. The production report API request still transmits explicit `from` and `to` parameters. Branch-reference requests now distinguish pending/error from a verified empty result; no backend authorization claim follows from that change.

## 9. Offline and Reconnect Behavior

The leaf ships local MSW handler/fixture/scenario sources. Runtime offline/reconnect behavior is only claimed where the source hooks define it; network execution is `DEFERRED_TO_HOST_RUNTIME`.

## 10. Security and PII Rules

Source verification in this isolated frontend leaf does not establish backend authorization, token-derived tenant identity, masking, or server-side redaction. These remain NOT_VERIFIED_IN_SCOPE and must not be claimed as supplied dependencies. The leaf uses the approved API transport boundary; do not place business entity records in browser storage or expose client secrets.

## 11. Accessibility Requirements

Interactive controls must retain semantic labels, keyboard operation, focus-visible indicators, live pending/error states, and WCAG 2.2 AA touch-target/contrast requirements. Existing component markup is preserved except for route/workflow ownership and file-path changes.

## 12. Background Tasks

No new background job or scheduler is introduced by this split. Any asynchronous refresh remains owned by the copied query/mutation hook.

## 13. Feature Flags

No new feature flag is invented. A flag is considered present only if a concrete key and its evaluation are found in the supplied source.

## 14. Cache Invalidation

The report-data and branch-reference queries use leaf-local query keys. This read-only report does not mutate business entities and must not invalidate sibling business caches. Host cache behavior not verifiable from the role source remains `NOT_VERIFIED_IN_SCOPE`.
## 15. Migration and Rollback

- **Migration scope:** This is a frontend feature contract. The supplied source does not establish a database/schema migration or a backend deployment migration for this leaf; do not infer or apply one from this document.
- **Forward change procedure:** Keep changes within this leaf's existing route, API-client, schema/type, hook, UI, locale, mock, and test ownership boundaries. Preserve the canonical URL configuration and all verified request/response behavior. Update source-derived inventory and regression coverage together when ownership changes.
- **Rollback procedure:** Revert the coordinated leaf-owned frontend changes as one unit, including related locale and test updates. Do not restore retired route aliases, stale imports, or undocumented backend contracts as part of rollback.
- **Verification gate:** Resolve leaf-local imports and physical inventory references; parse changed locale JSON and syntax-check changed TypeScript/TSX; run the host typecheck, tests, build, and route/browser checks when the host project environment is available. Those host checks are not claimed as run by this documentation repair.
- **Data safety:** No production data mutation or backend migration is authorized by this section. Any such operation requires a separately supplied, authoritative backend change plan.

## 16. Test Coverage Map

Co-located test sources verified in this leaf:
- `tests/AdminFinancePayrollReportDateRangeUtils.test.ts`
- `tests/api/AdminFinancePayrollReportFeatureUrlContract.test.ts`
- `tests/hooks/useAdminFinancePayrollReportLogic.test.ts`
- `tests/utils/AdminFinancePayrollReportApiResponse.test.ts`
- `tests/utils/AdminFinancePayrollReportFormatters.test.ts`

Test execution requires the host package manifest, installed test runner/dependencies, and authenticated runtime. Integrated execution is `DEFERRED_TO_HOST_RUNTIME` for this isolated role ZIP.

## 17. Architecture Exceptions

This leaf is owned exclusively by the Admin Finance domain. It contains no business imports from sibling leaves. API clients, report schemas, query state, fixtures, MSW handlers and tests are leaf-local copies, in accordance with strict module isolation/WET rules. The Reports catalog owns navigation links only and must not query or persist this report's business data.
## 18. Known Contract Gaps

- The source-declared `/admin/reports/export` literal lacks the host's raw binary-response/download contract; export must fail closed and must not fabricate a successful download.
- F-025/F-026 source URL conflicts remain unchanged in the owning original modules pending authoritative API evidence.
- Data Export and the dedicated 2FA lifecycle remain external-contract-gated.
- Host API-envelope implementation, public routing/rewrite behavior, and integrated test/build/runtime are outside this role ZIP and remain `DEFERRED_TO_HOST_RUNTIME` or `NOT_VERIFIED_IN_SCOPE`.
## 19. Rule Compliance Checklist

Evidence classifications are `VERIFIED`, `DERIVED`, `CONTRACT_MISSING`, or `NOT_VERIFIED`. No source/API claim is elevated to `VERIFIED` solely because a folder or documentation file exists.

## 20. Standalone Run, Mock & Test Harness

`contracts/host-stubs.d.ts`, `tests/harness/bootstrap.ts`, a provider harness, mutable module-owned MSW fixtures/handlers, and at least one local API route contract test are included. The host must provide the documented shared infrastructure stubs/dependencies.

## 21. Module Portability & Host Integration Guide

This module is designed for extraction into the canonical role container. Integration requires Next.js App Router, TypeScript path alias `@/*`, approved core API/logger/UI/socket/display helpers, and the package versions recorded in host configuration. Host config files are outside the supplied role ZIP.

## 22. Deliverables & Version History

Updated during Admin v46 domain-ownership correction after review identified that business reports must remain within their business domain. Canonical route and file references are checked against the final physical tree; backend endpoint literals remain source-defined and any unresolved external contract is called out in the release evidence.

### RBG 87 — Browser download lifecycle
The scoped report export mutation preserves existing binary transport fail-closed behavior and localized API failure feedback. When a verified Blob is returned, the temporary anchor is mounted only for click and removed in `finally`; its object URL is always revoked. Browser click/setup failures use existing localized export error feedback without surfacing raw error text. Actual browser integration and Blob backend contract remain NOT_VERIFIED.

## RBG122 — Source-level Payroll Report date/selector regression hardening

- Custom date URL changes are coalesced against pending Next.js navigation; intermediate route acknowledgments preserve the latest local edit, while unrelated Back/Forward navigation becomes authoritative. Identical navigation is skipped and invalidated pagination is removed.
- The displayed validity indicator shares the existing strict date-range validator with the report query; year `0000`, impossible dates and reversed ranges remain invalid.
- The custom calendar preserves an unacknowledged start-date click, uses 4-digit local civil years without JavaScript's `00–99` to `1900–1999` mapping, bounds navigation to years 0001–9999, and supports arrows, Home/End, PageUp/PageDown and Shift+PageUp/PageDown. Keyboard focus is restored after the new month commits; month buttons retain focus on repeated clicks.
- The branch/range selector restores focus after selection, supports Home/End keyboard navigation, scrolls the active option, and closes immediately if disabled during an open interaction.
- Regression tests: `AdminFinancePayrollReportRbg122DateFilter.test.tsx`, `AdminFinancePayrollReportRbg122Calendar.test.tsx`, `AdminFinancePayrollReportRbg122Dropdown.test.tsx`, `AdminFinancePayrollReportRbg122DateUtils.test.ts`, and host-only `playwright_E2E/finance_payroll_report_rbg122.spec.ts`. The repository-native tests are **authored, not executed**, because official host dependencies are unavailable.
- These checks do not certify backend filtering, binary export, accessibility under assistive technology, role/tenant isolation, or complete application behavior. Original API endpoints and permission boundaries are unchanged.

### v2 — Audit, Fixes & Re-verification
- Extracted thin Server Component `page.tsx` (`generateMetadata()` using standalone `admin_finance_payroll_report.metadata.*`) and client container `components/main_view/AdminFinancePayrollReportMain.tsx` wrapping `AdminFinancePayrollReportPayroll` inside `AdminFinancePayrollReportSectionErrorBoundary` (plus `motion-reduce:hidden` on export spinner).
- Added shared `isSamePayrollReportTenantScope` in `constants/AdminFinancePayrollReportQueryKeys.ts` (checking `queryKey[1]`) and guarded `placeholderData` on both `useAdminFinancePayrollReportLogic.ts` and `useAdminFinancePayrollReportBranchReference.ts`.
- Upgraded `AdminFinancePayrollReportSearchableDropdown.tsx` to `createPortal(..., document.body)` at `fixed z-40` with viewport clamping, auto-flip, capture `scroll`/`resize` listeners, trigger+portal outside-click check, focus restoration, removal of dead `animate-in`/`fade-in`/`zoom-in-95`, and standalone `admin_finance_payroll_report.searchableDropdown.*` keys.
- Updated `AdminFinancePayrollReportPayroll.tsx` (`thead z-10`, corner `th z-20`, `min-w-200`, removed redundant `overflow-x-auto`) and `AdminFinancePayrollReportDateRangePicker.tsx` popover dialog (`z-30` → `z-40`).
- Updated `loading.tsx` (`role="status"`, `aria-live="polite"`, `aria-busy="true"`, localized `sr-only`), `AdminFinancePayrollReportErrorFallback.tsx` (standalone `errorFallback.*` + `h2` + `focus-visible:ring-focus-ring`), `AdminFinancePayrollReportNotFound.tsx` (standalone `notFound.*` + `h2` + `focus-visible:ring-focus-ring`), `contracts/host-stubs.d.ts` (1:1 parity), and `mocks/scenarios/admin_finance_payroll_report.scenarios.ts` (`StatusCodes`, UUIDv4 `EMPTY` `requestId`, mandatory `error` field on failures).
- **Business file count:** 44 business `.ts`/`.tsx` files excluding `tests/`, `mocks/`, `contracts/` (71 total files) — single cohesive Payroll Report workflow.
- **Known open gaps (`⚠️`):** `/admin/reports/export` binary response/download contract missing (fail-closed); `ISSUE-132` aggregate-only fixtures; `ADMIN_FINANCE_PAYROLL_REPORT_DEFAULT_CURRENCY_CODE = 'INR'` hardcoded fallback (`CONTRACT_MISSING`); cross-domain `/admin/reports/payroll` & `/admin/branches/fetchBranches` ownership pending backend confirmation; live backend/OpenAPI/RBAC/Playwright/7-viewport/Web Vitals checks deferred to host runtime.

### Unit 20 Deep Integration Parity Repair (2026-12-29)
- Fixed **P0 Zod crash** on `GET /api/v1/admin/reports/payroll/branch-references`: `admin_finance_payroll_report_branch_reference_api.ts` now accepts direct BE array `PayrollBranchRefView[]` (and legacy `{ items: [...] }`) with optional `code` and normalizes to `{ items }`.
- Fixed **P1 MSW URL mismatch**: `AdminFinancePayrollReportBranchReferenceMockHandlers.ts` updated from stale `*/api/v1/admin/branches/fetchBranches` to canonical `*/api/v1/admin/reports/payroll/branch-references`.
- Extended `PayrollSummaryRow` with `currency`, `totalPayrollMinor`, `paidMinor`, `pendingMinor`, `advancesMinor` and `AdminFinancePayrollReportBranchReference` with optional `code`.
- Switched `AdminFinancePayrollReportPayroll.tsx` KPI cards (uniform derived currency) and table rows (`row.currency`) away from hardcoded default; fixed sticky corner `th z-20→z-10` and dropped `z-10` from body `td`.
- Updated CSV export in `admin_finance_payroll_report_api.ts` to include `Currency` column and major decimal amounts (`(minor / 100).toFixed(2)`).
- Added `currency: 'INR'` to `AdminFinancePayrollReportMockFixtures.ts` and added `tests/components/AdminFinancePayrollReportParityAndSticky.test.tsx`.
