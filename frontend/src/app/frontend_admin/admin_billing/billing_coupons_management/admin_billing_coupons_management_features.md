---
feature: "coupons_management"
owner_role: "admin"
module_version: 26
api_contract_source: "enterprise-audit-repair"
last_verified_date: "2026-12-29"
last_verified_commit: "NOT_AVAILABLE_NO_GIT_METADATA"
documentation_status: "current"
portability_score: "NOT_VERIFIED"
---

# Coupons Management — Canonical Feature Contract


> **Canonical-only frontend routing:** this module supports only its canonical route(s) in the role map. Retired frontend path aliases, catch-all dispatchers, duplicate route trees, and compatibility redirects are removed. Former frontend paths do not redirect. Domain-root `page.tsx` retains only the architecture-required redirect to its default canonical leaf. Backend API URL literals and verified request/response contracts are unchanged.


> Admin v47 clean-break source-level re-audit (2026-10-29): canonical-only routing, route-to-leaf mapping, TypeScript-family syntax, local import resolution, module boundaries, source-level safety patterns, mutation idempotency headers, form validation mapping, and available mock/test paths were statically rechecked. This is not an integrated host typecheck, production build, executed unit test, authenticated browser test, or proof of backend contract compliance. Remaining route/API/runtime exceptions are enumerated in the current audit_evidence/ directory.

## 1. Scope and Non-Scope

The Admin Coupons module lets administrators maintain promotional coupon records used by the gym platform. Users can review coupon KPIs, search and filter the coupon list, create coupons, edit existing coupons, delete coupons, and toggle coupon availability. The module owns coupon validation, idempotent mutation handling, query invalidation, and localized UI. It does not manage subscription plans, payments, or member eligibility outside the coupon contract.

**Owned artifacts:** local route entry, UI components, hooks, API clients, schemas/types, module state, mocks, tests and EN/HI locales listed in this document.

**Non-scope:** global application wiring, host `globals.css` token mapping, root Next.js rewrites, backend authorization/tenant isolation, and backend data migrations. These cannot be changed or proved from this role ZIP.

## 2. Screen Inventory

| Route / source route | Entry | Main view / evidence |
|---|---|---|
| `/frontend_admin/admin_billing/billing_coupons_management` | `page.tsx` | canonical route from leaf URL config; main view `admin_billing/billing_coupons_management/components/main_view/AdminBillingCouponsManagementMain.tsx` |

**Page lifecycle entries:** `page.tsx` present; `loading.tsx` present; `error.tsx` present; `not-found.tsx` present.

## 3. Navigation Contract

- **Canonical leaf:** `frontend_admin/admin_billing/billing_coupons_management/`
- **URL config:** `config/admin_billing_coupons_management.url_config.ts`
- **Canonical route from config:** `/frontend_admin/admin_billing/billing_coupons_management`
- **Main view imported by page.tsx:** `admin_billing/billing_coupons_management/components/main_view/AdminBillingCouponsManagementMain.tsx`.
- **URL literals in config:** `/frontend_admin/admin_billing/billing_coupons_management`, `/frontend_admin/admin_dashboard/dashboard_overview`, `/frontend_admin/admin_gyms/gyms_branches_directory`, `/admin/coupons`, `/admin/coupons/kpis`, `/admin/coupons/branch-references`

## 4. API Contract

**API client files:**
- `api/admin_billing_coupons_management_api.ts`
- `utils/AdminBillingCouponsManagementApiResponse.ts` — leaf-local ApiResponse envelope validation and HTTP 400 field-error mapping.

**Exported API operations detected:**
- `fetchCoupons`
- `fetchKPIs`
- `fetchBranchReferences`
- `createCoupon`
- `updateCoupon`
- `deleteCoupon`
- `toggleCoupon`

**Endpoint literals in the feature URL config:**
- `/admin/coupons`
- `/admin/coupons/kpis`
- `/admin/coupons/branch-references`

**Request/response authority:** use the API client, Zod schemas, TypeScript DTOs and local MSW handlers together. The host API transport implementation is absent; no response envelope, Blob handling, or auth behavior beyond local source evidence is certified here.

## 5. Query Key Registry

**Query key files:**
- `constants/AdminBillingCouponsManagementQueryKeys.ts`

**Named keys/properties detected:**
- `ADMIN_COUPONS_QUERY_KEYS`
- `all`
- `lists`
- `list`
- `branchReferences`
- `details`
- `detail`
- `key`

## 6. Mutation Inventory

**Mutation hooks:**
- `hooks/useAdminBillingCouponsManagementMutations.ts`
- `hooks/useAdminBillingCouponsManagementUnsavedChangesGuard.ts`

**Mutation operations detected in hook identifiers:**
- `useAdminCouponsMutations`
- `createMutation`
- `updateMutation`
- `deleteMutation`
- `toggleMutation`

**Safety note:** state-changing API calls must use the host-approved `Idempotency-Key: UUIDv4` behavior; static presence alone does not prove runtime uniqueness or retry correctness.

## 7. Permissions and Role Rules

- **Role container:** `frontend_admin/` → Admin role surface.
- **Frontend permission evidence:** `usePermissions()` scopes list, KPI, and branch-reference cache keys by `tenantId` and `userId`; destructive coupon deletion enforces typed `DELETE` confirmation (`requireTyping: true`).
- **Destructive/financial UI:** must remain behind the module’s documented confirmation/permission flow; backend authorization is not evaluated in this role-only audit.
- **Sensitive data:** list/detail masking behavior must remain feature-owned; no role-independent global business masking layer is introduced.

Role and tenant authorization must be enforced by the backend; frontend visibility is not a security boundary. Do not broaden privileges when repairing UI controls.

## 8. State Ownership

**Local state and data-flow hooks:**
- `state/useAdminBillingCouponsManagementStore.ts`
- `hooks/useAdminBillingCouponsManagementLogic.ts`
- `hooks/useAdminBillingCouponsManagementMutations.ts`
- `hooks/useAdminBillingCouponsManagementUnsavedChangesGuard.ts`

**Persistent module store files:**
- `state/useAdminBillingCouponsManagementStore.ts`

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
- `schemas/AdminBillingCouponsManagementSchemas.ts`

## 11. Accessibility Requirements

Static source inventory for this leaf: **27** `aria-*` attributes, **11** visible `<label>` elements and **10** status/alert roles were detected. A source count does not prove WCAG conformance.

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
- `ADMIN_COUPONS_QUERY_KEYS.key('list') `

**Query key files:** `constants/AdminBillingCouponsManagementQueryKeys.ts`.

Mutations should invalidate only the query families affected by their real API changes. Avoid broad unrelated invalidation and avoid optimistic state changes without rollback handling.

## 15. Migration and Rollback

No database migration or backend schema migration is owned in this frontend leaf. Route changes must preserve the current URL config and be recorded in the role route-preservation matrix. Rollback for frontend-only changes is the versioned source patch plus restoration of the prior module route entry; host rewrites must be rolled back separately in the host repository because they are not included here.

## 16. Test Coverage Map

Co-located test sources verified in this leaf:
- `tests/components/modal/AdminBillingCouponsManagementModalAccessibility.test.tsx`
- `tests/hooks/useAdminBillingCouponsManagementLogic.test.ts`
- `tests/hooks/useAdminBillingCouponsManagementModalForm.test.ts`
- `tests/hooks/useAdminBillingCouponsManagementMutations.test.tsx`
- `tests/hooks/useAdminBillingCouponsManagementUnsavedChangesGuard.test.ts`
- `tests/mocks/fixtures/AdminBillingCouponsManagementMockState.test.ts`
- `tests/scenarios/AdminBillingCouponsManagementScenarios.test.ts`
- `tests/store/useAdminBillingCouponsManagementStore.test.ts`
- `tests/utils/AdminBillingCouponsManagementApiResponse.test.ts`
- `tests/utils/AdminBillingCouponsManagementCurrencyUnits.test.ts`
- `tests/utils/AdminBillingCouponsManagementFormatCurrency.test.ts`
- `tests/utils/AdminBillingCouponsManagementFormatters.test.ts`

Test execution requires the host package manifest, installed test runner/dependencies, and authenticated runtime. Integrated execution is `DEFERRED_TO_HOST_RUNTIME` for this isolated role ZIP.

**RBG131 coupon regression additions (authored, host tests NOT EXECUTED):** `tests/components/AdminBillingCouponsConfirmationQueue.test.tsx`, `tests/components/AdminBillingCouponsModalSafety.test.tsx`, `tests/components/AdminBillingCouponsPaginationBoundary.test.tsx`, `tests/hooks/AdminBillingCouponsUrlRapidEdits.test.tsx`; existing coupon-logic hook test updated for awaited `mutateAsync`. Source-level stand-in checks cover FIFO modal identity, typed phrase, single-flight coupon writes, URL coalescing and pagination. The client-side action lock does not prove backend idempotency or RBAC, and no live payment/coupon write was performed.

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
| 02 | Feature-local documentation trio exists | `PASS` | `admin_billing_coupons_management_features.md`, `admin_billing_coupons_management_forbidden.md`, `admin_billing_coupons_management_theme_contract.md` present in this leaf; physical existence only, content compliance not implied |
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
| 16 | Accessible attributes are present in UI source | `PASS` | 27 aria attributes; 11 labels |
| 17 | Loading/error status announcements are present | `PASS` | 10 status/alert roles |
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

**Primary route:** the source route listed in Section 2. **Module path:** `frontend_admin/admin_billing/billing_coupons_management/`.

**Tests:** in a complete host checkout, run the repository's approved test command scoped to this leaf, for example `npm run test -- frontend_admin/admin_billing/billing_coupons_management/tests`. This archive has no root `package.json` or test-runner config, so the command cannot be run here and is not represented as passing.

**Mocks:** fixtures and handlers listed below provide the current source-owned mock boundary:
- `mocks/fixtures/AdminBillingCouponsManagementMockFixtures.ts`
- `mocks/fixtures/AdminBillingCouponsManagementMockState.ts`
- `mocks/handlers/AdminBillingCouponsManagementMockHandlers.ts`
- `mocks/scenarios/admin_billing_coupons_management.scenarios.ts`

**Scenario support source:**
- `mocks/scenarios/admin_billing_coupons_management.scenarios.ts`

Active scenarios use the feature-owned handler arrays. The scenario helper can inject `SERVER_500`, a 15-second `TIMEOUT`, or `UNAUTHORIZED` failure envelopes against a caller-supplied verified route. `EMPTY` requires a caller-supplied response payload that matches the endpoint's real schema; the helper never guesses this shape. Contract-blocked modules retain their blocked disposition rather than creating fake endpoints. Scenario test sources are present, but test execution is `DEFERRED_TO_HOST_RUNTIME` because host dependencies and scripts are absent. Test credentials are not embedded in this ZIP; use host-approved non-production test identities only.

## 21. Module Portability & Host Integration Guide

1. **Copy the leaf** `frontend_admin/admin_billing/billing_coupons_management/` without sibling business modules.
3. **Provide verified host infrastructure** for `@/lib/api`, logging, auth/session, socket clients, global zero-business UI primitives, theme tokens and localization. Only use dependencies actually imported by this leaf.
4. **Run validation** using host `tsc --noEmit`, lint, module unit tests/MSW, production build and Playwright E2E. None of these host-dependent commands is claimed to pass from this isolated archive.

### Approved External Dependencies

**Host/application infrastructure imports found in this leaf:**
- `@/app/frontend_admin/admin_navigation/components/AdminNavigationLayoutErrorFallback`
- `@/app/frontend_admin/admin_navigation/components/AdminNavigationLayoutPagination`
- `@/app/frontend_admin/admin_navigation/components/AdminNavigationLayoutStatCard`
- `@/app/frontend_admin/admin_navigation/components/AdminNavigationLayoutTableSkeleton`
- `@/app/frontend_admin/admin_navigation/components/feedback/AdminNavigationLayoutBackendMessage`
- `@/app/frontend_admin/admin_navigation/components/feedback/AdminNavigationLayoutToastService`
- `@/app/frontend_admin/admin_navigation/components/progress_bar/AdminNavigationLayoutProgressBar`
- `@/app/frontend_admin/admin_navigation/components/searchable_dropdown/AdminNavigationLayoutSearchableDropdown`
- `@/app/frontend_admin/admin_navigation/components/shell/AdminNavigationLayoutNotFound`
- `@/app/frontend_admin/admin_navigation/hooks/useAdminNavigationLayoutConfirm`
- `@/app/frontend_admin/admin_navigation/hooks/useAdminNavigationLayoutUrlQuerySync`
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

## Admin v51 RBG4 — Coupon Contract and Lifecycle Corrections (2026-11-01)

- `ISSUE-019`: Browser URL navigation now hydrates missing `search`, `status`, `dateRange`, and `page` keys to their configured defaults, while preserving unrelated query keys on local updates. Navigation hydration is insulated from stale store snapshots.
- `ISSUE-020/021`: Date-only API and form fields share a timezone-safe `YYYY-MM-DD` parser/formatter validation contract; malformed and impossible dates reject. Currency decimal text uses precision validation without binary floating-point integer multiplication.
- `ISSUE-022`: Mutation test fixture now uses canonical `percentage` type and excludes display-only `assignedGymNames` from the write DTO.
- `ISSUE-023/024`: Coupon confirmation props use fully qualified feature names and canonical `*.types.ts` files; unsaved-changes hook primary export now matches its file basename.
- **Confirmed source render defect discovered during RBG4:** Feature-local confirmation context is mounted by the route and isolated harness; its FIFO modal behavior is preserved.
- `ISSUE-025/027`: Host-versus-local ownership of generic zero-business primitives remains an open architecture/source conflict and is **NOT** marked resolved by this checkpoint. Preserve self-contained module copies until a verified public host primitive contract can safely replace them without cross-submodule business coupling.
- `ISSUE-008` recurrence: Coupons loading announces progress to screen readers; browser/AT testing remains deferred.
- Regression suite additions and updated tests are included; React/Zod/Vitest/browser execution requires host dependencies and must not be represented as passed from static parsing.


## RBG 5 — Verified local source change (2026-11-01)

- `ISSUE-030` recurrence: dirty-form guard no longer intercepts target-new-tab/window, download or rel=external links; ordinary same-tab internal transitions retain the confirmation dialog. Hook regression tests updated. Browser integration remains `DEFERRED_TO_HOST_RUNTIME`.


## RBG37 — URL path-segment safety (source-backed repair)
The existing `ADMIN_COUPONS_API.detail` dynamic URL builder refuses empty, whitespace-only, `.` or `..` identifiers before inserting a dynamic path segment. Other identifiers remain `encodeURIComponent` encoded. Feature-local regression coverage checks the existing ordinary URL, encoded delimiters, and fail-closed reserved identifiers. External backend authorization and live API reachability remain `DEFERRED_TO_HOST_RUNTIME`.


### RBG 41 — Coupon retry intent and local date display
Coupon create/update idempotency intent is keyed by its normalized payload tuple, not only the action name. Identical retries retain the key; changed payloads receive a new key. The client-side edit eligibility date is compared against the browser local calendar day, consistent with the date-only form validator. The authoritative backend timezone for coupon expiry is NOT VERIFIED and remains contract-dependent.


### RBG 42 — Mock identity and pagination
Mock-created coupon records receive UUID-based identifiers rather than timestamp-only IDs. Mock list pagination enforces finite positive safe integer page/limit parameters. These are MOCK-only safeguards; they do not establish backend write/idempotency behavior.

### RBG 56 — user-visible error privacy

4 mutation failure callbacks display only localized retry guidance, preserving existing toast identifiers, mutation payloads, success behavior, idempotency and backend API paths.

Source verification is bounded to the affected frontend handlers. Backend contracts and host-runtime validation remain pending.


### RBG 66 — controlled pagination correctness
Untrusted page changes from the URL synchronization adapter now accept only positive safe integer values. Invalid decimals, exponent strings, Infinity, zero and unsafe integers fall back to page one before updating leaf store; valid integer pages preserve behavior. Hook integration/host tests remain unexecuted.


### RBG 79–81 repair evidence
RBG80: Coupon activation and deactivation retry intents are independent, with action-level stale/expired row guard. Backend toggle concurrency remains unverified.

RBG80 local-day consistency: coupon table action disabled states use the same local `yyyy-MM-dd` calendar-day comparison as the owning create/edit/toggle hook; original UTC date formatter and its independent tests remain available. Backend expiry timezone policy remains an external product contract.

### RBG 103 — Safe coupon usage limits
Coupon usage limits are decimal positive safe integers. Form validation and direct save normalization use the same module-owned guard; hexadecimal/exponent, fractional, coercible and unsafe integer forms are rejected before mutation. API contract unchanged; host runtime not verified.

## Unit 03 Source Audit & Repair (2026-12-21, v25)
- **Business source file count (Rule 11c):** **63** counted `.ts`/`.tsx` files (excluding `page/loading/error/not-found`, `config/`, `contracts/`, `locales/`, `mocks/`, `tests/`). Single primary operational workflow (**Coupon Lifecycle Management**: list/KPIs/create/edit/toggle/delete); count is elevated by module-local self-contained UI primitives and fine-grained `types/`/`utils/` files. Do not artificially split one cohesive CRUD lifecycle.
- **Confirmed source defects fixed:**
  - Scope-aware `placeholderData` in `hooks/useAdminBillingCouponsManagementLogic.ts` (prevents tenant/user data leak on `visibilitychange`/scope switch).
  - Normalized tenant/user scope on `ADMIN_COUPONS_QUERY_KEYS` including optional `scope` on `details`/`detail`.
  - Real payload-fingerprinted `lastWriteIntentIdRef` cleanup on confirmed modal abandonment (`clearLastWriteIntent`).
  - Safe 4xx domain message passthrough via `utils/AdminBillingCouponsManagementSafeError.ts` while hiding raw `Error`/5xx/SQL/secrets/internals.
  - Fail-closed `useAdminNavigationLayoutConfirm()` fallback (`async () => false` instead of `async () => true`).
  - Module-local `components/feedback/AdminBillingCouponsManagementToastViewport.tsx` (`z-50`) mounted in `Main` so coupon feedback toasts actually render standalone and inside `ADMINLayout`.
  - Module-local `components/shell/AdminBillingCouponsManagementSectionErrorBoundary.tsx` wrapping KPIs, Toolbar, Table, and Modal.
  - `components/searchable_dropdown/AdminBillingCouponsManagementSearchableDropdown.tsx` upgraded to `createPortal(..., document.body)` at `z-40` with viewport clamping, auto-flip, scroll/resize sync, `Home`/`End` keys, trigger focus restoration, and dead `animate-in` removal.
  - Z-index scale aligned: `Table` sticky `thead` `z-10` / corner `th` `z-20`, `Modal` `z-30` (`max-h-dialog-mobile md:max-h-dialog-desktop`), `SearchableDropdown` portal `z-40`, `ConfirmModal` `z-50` (`max-h-dialog-mobile md:max-h-dialog-desktop`, explicit props instead of `{...props}`, dead `animate-in` removed), `ToastViewport` `z-50`.
  - `Table`: `max-h-[640px]` -> `max-h-160`, `COUPONS_ITEMS_PER_PAGE`, unique badge `data-testid`, safer gym keys.
  - `Toolbar` & `EmptyState`: stopped mounting duplicate `useAdminCouponsLogic()` queries/URL-sync hooks; added filtered empty state + Clear Filters CTA.
  - Standalone EN/HI localization: added missing `coupons.validation.maxTwoDecimals`, translated `e.g.` in HI, added `coupons.shared.*` keys across all module-local components and `loading.tsx`.
  - `utils/AdminBillingCouponsManagementApiResponse.ts` tightened to `<= 120` lines.
  - `contracts/host-stubs.d.ts` aligned 1:1 with `src/lib/api.ts` and `src/lib/display_value.ts`.
  - `mocks/scenarios/admin_billing_coupons_management.scenarios.ts`: UUIDv4 `requestId` on `EMPTY` and canonical `error` field on failure envelopes.
  - Removed 2 unused 1-line barrel files (`types/admin_billing_coupons_management_confirm_{modal,provider}.types.ts`).
- **Remaining honest `⚠️` / host-boundary gaps:**
  - `components/feedback/AdminBillingCouponsManagementConfirmProvider.tsx` still imports `ConfirmContext` from `admin_navigation` so shared shell guards and module hooks share one confirmation queue.
  - `src/lib/adminMockHandlers.ts:31` imports fixtures from this leaf (host file left read-only).
  - Backend repo absent: RBAC, tenant isolation, server expiry timezone policy, idempotency deduplication, and 1:1 backend controller ownership remain `⚠️`.
  - Browser runtime / Playwright E2E not executed in this no-browser source audit pass.
