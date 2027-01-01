---
feature: "admin_sales_membership_report"
owner_role: "admin"
module_version: 2
api_contract_source: "web-zip-extraction"
last_verified_date: "2026-12-29"
last_verified_commit: "host-unavailable"
documentation_status: "current"
portability_score: "NOT_VERIFIED"
---

# Admin Membership report — Autonomous Submodule Specification


> **Canonical-only frontend routing:** this module supports only its canonical route(s) in the role map. Retired frontend path aliases, catch-all dispatchers, duplicate route trees, and compatibility redirects are removed. Former frontend paths do not redirect. Domain-root `page.tsx` retains only the architecture-required redirect to its default canonical leaf. Backend API URL literals and verified request/response contracts are unchanged.


> Derived from the supplied Admin role module source and the approved V2.11 decomposition plan. External API/host contracts are not inferred.

## 1. Scope and Non-Scope

**Owning capability:** Membership report within the Admin Sales domain. This leaf is a direct child of `admin_sales/` and is the autonomous route for the `membership_report` workflow.

**In scope:** this leaf’s route entry, workflow component(s), locally copied hooks/API/types/schemas, mock scenario and tests described in the source inventory. **Out of scope:** sibling leaf business code, host-global infrastructure, and unverified backend behavior.

## 2. Screen Inventory

- Route: `/frontend_admin/admin_sales/sales_membership_report`.
- Main capability: `Membership report`.
- Primary view source: `components/membership_report/AdminSalesMembershipReportMembershipReport.tsx` (derived from the pre-split module source).
- Loading/error/not-found route entries remain co-located.

## 3. Navigation Contract
- **Canonical route:** `/frontend_admin/admin_sales/sales_membership_report`.
- **Owning domain:** `admin_sales/`; this leaf is exposed by its domain's secondary navigation.
- **Routing rule:** this leaf has no compatibility alias or legacy redirect. The parent domain root retains only its architecture-required default redirect to its first canonical leaf.
## 4. API Contract

- `membershipReport` — `GET /api/v1/admin/sales/membership-report` (1:1 owned by `sales-membership-report`).
- No additional business endpoints are owned by this leaf. Sales overview/referrals, all memberships, pending payments, and store-sales endpoints are owned by their respective sibling submodules.

## 5. Query Key Registry

Query keys remain module-prefixed in `constants/AdminSalesMembershipReportQueryKeys.ts`. This leaf creates one report query for `/admin/sales/membership-report`; it does not fetch overview, referral, pending-payment, all-membership, or store-sales data.

## 6. Mutation Inventory

This is a read-only report workflow and has no business mutation endpoint. Export is not claimed by this page. No endpoint, request parameter, response field, or external business invariant is invented.

## 7. Permissions and Role Rules

Permission and role checks are inherited from the source components/hooks and are not expanded by this move. If the source ZIP does not contain a permission contract for a control, that contract remains `NOT_VERIFIED`; this document does not invent a permission matrix.

## 8. State Ownership

Server data is managed by TanStack Query v5 in leaf-local hooks/API code. URL-backed state remains in Next.js search parameters; transient modal/form state remains in the leaf-local Zustand store and RHF/Zod hooks where present.

## 9. Offline and Reconnect Behavior

The leaf ships one MSW handler and fixtures for `/admin/sales/membership-report`. Real network/offline behavior is `DEFERRED_TO_HOST_RUNTIME`.

## 10. Security and PII Rules

The decomposition preserves existing masking, nullable-value display, authorization boundaries, tenant identity source, and redaction code by copying those dependency files into the leaf. Do not place business entity records in browser storage or expose client secrets.

## 11. Accessibility Requirements

Interactive controls must retain semantic labels, keyboard operation, focus-visible indicators, live pending/error states, and WCAG 2.2 AA touch-target/contrast requirements. Existing component markup is preserved except for route/workflow ownership and file-path changes.

## 12. Background Tasks

No new background job or scheduler is introduced by this split. Any asynchronous refresh remains owned by the copied query/mutation hook.

## 13. Feature Flags

No new feature flag is invented. A flag is considered present only if a concrete key and its evaluation are found in the supplied source.

## 14. Cache Invalidation

The query key is namespaced to `admin_sales` and `membership-report`, including search, range, branch, and custom date bounds. Retry is wired to that query only; cross-workflow cache effects are not introduced.

## 15. Migration and Rollback

- **Migration scope:** This is a frontend feature contract. The supplied source does not establish a database/schema migration or a backend deployment migration for this leaf; do not infer or apply one from this document.
- **Forward change procedure:** Keep changes within this leaf's existing route, API-client, schema/type, hook, UI, locale, mock, and test ownership boundaries. Preserve the canonical URL configuration and all verified request/response behavior. Update source-derived inventory and regression coverage together when ownership changes.
- **Rollback procedure:** Revert the coordinated leaf-owned frontend changes as one unit, including related locale and test updates. Do not restore retired route aliases, stale imports, or undocumented backend contracts as part of rollback.
- **Verification gate:** Resolve leaf-local imports and physical inventory references; parse changed locale JSON and syntax-check changed TypeScript/TSX; run the host typecheck, tests, build, and route/browser checks when the host project environment is available. Those host checks are not claimed as run by this documentation repair.
- **Data safety:** No production data mutation or backend migration is authorized by this section. Any such operation requires a separately supplied, authoritative backend change plan.

## 16. Test Coverage Map

Co-located test sources verified in this leaf:
- `tests/api/AdminSalesMembershipReportFeatureUrlContract.test.ts`
- `tests/hooks/useAdminSalesMembershipReportLogic.test.ts`
- `tests/hooks/useAdminSalesMembershipReportReportingQueries.test.tsx`
- `tests/utils/AdminSalesMembershipReportApiResponse.test.ts`
- `tests/utils/AdminSalesMembershipReportDateRangeUtils.test.ts`
- `tests/utils/AdminSalesMembershipReportFilterMembershipReportRows.test.ts`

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

### v2 Audit & Hardening (Unit 39)
- Added `components/feedback/AdminSalesMembershipReportSafeError.ts` and routed `getAdminBackendMessage` through it to mask 5xx/SQL/HTML/JS/network/stack messages.
- Fixed Hindi locale placeholder mismatch in `locales/admin_sales_membership_report_hi.json` (`auto_sortBy`: `{header}` → `{label}`).
- Added `AdminSalesMembershipReportTenantScope` (`userId` included) and `isSameMembershipReportTenantScope` guard for `placeholderData` in `constants/AdminSalesMembershipReportQueryKeys.ts` and `hooks/useAdminSalesMembershipReportReportingQueries.ts`.
- Added `components/shell/AdminSalesMembershipReportSectionErrorBoundary.tsx` wrapping both filter and report sections in `page.tsx`.
- Converted `loading.tsx` to an async Server Component using `getTranslations('sales')` with `role="status"`, `aria-busy="true"`, `aria-live="polite"`, `sr-only` text, and `h-11` skeleton rows.
- Upgraded `AdminSalesMembershipReportSearchableDropdown.tsx` to a `document.body` portal (`fixed z-40`) with viewport clamping/auto-flip (`POPOVER_GAP`), scroll(capture)/resize listeners, and removed dead `animate-in` classes.
- Aligned `AdminSalesMembershipReportMembershipReport.tsx` table stacking (`thead` `z-10`, corner `th` `z-20`, body/total sticky `td` `z-10`), scroll bounds (`max-h-160`, `min-w-200`), `tabular-nums`, and `hover:text-primary-text` contrast.
- Fixed `AdminSalesMembershipReportNotFound.tsx` heading (`h3` → `h2`) and `aria-hidden="true"` on decorative icons (`NotFound`, `EmptyState` with `text-primary-text`).
- Replaced literal HTTP status codes with `StatusCodes.*` in `mocks/scenarios/admin_sales_membership_report.scenarios.ts` (plus UUIDv4 `EMPTY` `requestId`) and `tests/utils/AdminSalesMembershipReportApiResponse.test.ts`.
- Preserved `AdminSalesFormatCurrency(..., undefined, locale)` fail-closed behavior (backend `currencyCode` pending; never invent `'INR'`).
