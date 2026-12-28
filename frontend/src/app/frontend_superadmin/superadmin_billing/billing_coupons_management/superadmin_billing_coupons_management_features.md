---
feature: "superadmin_billing_coupons_management"
owner_role: "superadmin"
module_version: 18
source_archive: "frontend-superadmin-v12-FINAL.zip"
api_contract_source: "web-zip-extraction"
last_verified_date: "2026-10-30"
last_verified_commit: "host-unavailable"
documentation_status: "v12-source-static-audited; host-runtime-deferred"
portability_score: "NOT_YET_VERIFIED (target 8/8)"
---

# Superadmin Coupons Management — Autonomous Sub-Module Contract

This specification was generated from the supplied Superadmin web ZIP and the original domain feature contract `superadmin_billing_features.md`. The inherited master contract remains at the parent domain root; this leaf document records the current autonomous leaf ownership after RBG1 structural migration. Any unknown contract is explicitly marked `NOT_VERIFIED` or `BLOCKED_BY_SUPPLIED_CONTRACT` rather than inferred.

## 1. Scope and Non-Scope (Module Purpose, System Context & Dependencies)

Coupon creation, editing, deletion/restoration and status maintenance; redemption detail is a coupon-owned drawer, not a separate entity workflow. Superadmins use this workspace within the existing server-provided role scope. Components, contracts, API calls, query state, mocks and tests remain owned by this leaf. Backend permission enforcement and host runtime integration are outside this source-only evidence boundary.

## 2. Screen Inventory & Component Responsibility Map

### Route-entry evidence

| Entry file | Filesystem-derived route | Evidence boundary |
| --- | --- | --- |
| `page.tsx` | /frontend_superadmin/superadmin_billing/billing_coupons_management | Canonical route entry present in owning feature module; host alias redirects are specified separately |
| `loading.tsx` | `/frontend_superadmin/superadmin_billing/billing_coupons_management (loading.tsx)` | Canonical route entry present in owning feature module; host alias redirects are specified separately |
| `error.tsx` | `/frontend_superadmin/superadmin_billing/billing_coupons_management (error.tsx)` | Canonical route entry present in owning feature module; host alias redirects are specified separately |
| `not-found.tsx` | `/frontend_superadmin/superadmin_billing/billing_coupons_management (not-found.tsx)` | Canonical route entry present in owning feature module; host alias redirects are specified separately |

### Leaf-owned artifact inventory

| Category | File count | Representative source paths (relative to this leaf) |
| --- | ---: | --- |
| `api/` | 2 | `api/superadmin_billing_coupons_management.api.ts`, `api/superadmin_billing_coupons_management_api_fetch.api.ts` |
| `components/` | 11 | `components/coupons_management_empty_state/SuperadminBillingCouponsManagementEmptyState.tsx`, `components/coupons_management_forms_and_filters/SuperadminBillingCouponsManagementDateFilterDropdown.tsx`, `components/coupons_management_header/SuperadminBillingCouponsManagementHeader.tsx` |
| `config/` | 3 | `constants/superadmin_billing_coupons_management.constants.ts`, `api/superadmin_billing_coupons_management.query_keys.ts`, `config/superadmin_billing_coupons_management.url_config.ts` |
| `contracts/` | 1 | `contracts/host-stubs.d.ts` |
| `hooks/` | 9 | `hooks/useSuperadminBillingCouponsManagement.ts`, `hooks/useSuperadminBillingCouponsManagementCouponRedemptions.ts`, `hooks/useSuperadminBillingCouponsManagementDialogFocus.ts` |
| `locales/` | 2 | `locales/superadmin_billing_coupons_management_en.json`, `locales/superadmin_billing_coupons_management_hi.json` |
| `mocks/` | 3 | `mocks/fixtures/SuperadminBillingCouponsManagementMockFixtures.ts`, `mocks/handlers/SuperadminBillingCouponsManagementMockHandlers.ts`, `mocks/scenarios/superadmin_billing_coupons_management.scenarios.ts` |
| `schemas/` | 1 | `schemas/superadmin_billing_coupons_management_contract.schemas.ts` |
| `state/` | 1 | `state/SuperadminBillingCouponsManagementGitkeep` |
| `tests/` | 22 | `tests/SuperadminBillingCouponsManagementBasic.test.tsx`, `tests/constants/SuperadminBillingCouponsManagementConstants.test.ts`, `tests/harness/SuperadminBillingCouponsManagementHarness.tsx` |
| `types/` | 12 | `types/superadmin_billing_coupons_management.types.ts`, `types/superadmin_billing_coupons_management_coupon_edit_modal.types.ts`, `types/superadmin_billing_coupons_management_coupon_modal.types.ts` |
| `utils/` | 7 | `utils/SuperadminBillingCouponsManagementDateRangeUtils.ts`, `utils/SuperadminBillingCouponsManagementDateUtils.ts`, `utils/SuperadminBillingCouponsManagementDiscountValueUtils.ts` |

### Direct leaf-root files

- `error.tsx`
- `loading.tsx`
- `not-found.tsx`
- `page.tsx`

This inventory is generated from the current filesystem and is authoritative for file placement only. Component responsibility and supported business behavior must be inferred from the actual source implementation, not from filenames alone.



### v18 physical component inventory


| Owned component | Source responsibility |
|---|---|
| components/SuperadminBillingCouponsManagementPageSuspenseSkeleton.tsx | Feature-local route loading skeleton for billing_coupons_management, with no sibling-module dependencies. |
| components/coupons_management_empty_state/SuperadminBillingCouponsManagementEmptyState.tsx | Renders/orchestrates SuperadminBillingCouponsEmptyState within its owning Superadmin feature module; no direct backend implementation. |
| components/coupons_management_forms_and_filters/SuperadminBillingCouponsManagementDateFilterDropdown.tsx | Renders/orchestrates SuperadminBillingCouponsManagementDateFilterDropdown within its owning Superadmin feature module; no direct backend implementation. |
| components/coupons_management_header/SuperadminBillingCouponsManagementHeader.tsx | Renders/orchestrates SuperadminBillingCouponsHeader within its owning Superadmin feature module; no direct backend implementation. |
| components/coupons_management_main/SuperadminBillingCouponsManagementMain.tsx | Renders and orchestrates SuperadminBillingCouponsMain for the owning Superadmin feature module; presentation stays free of direct API calls. |
| components/coupons_management_modals/SuperadminBillingCouponsManagementCouponEditModal.tsx | Renders the Edit Coupon modal form. Manages its own local form state via React Hook Form. No API calls — delegates save to onSubmit prop. |
| components/coupons_management_modals/SuperadminBillingCouponsManagementCouponModal.tsx | Renders the Create Coupon modal form. Receives form state via props from useCouponsPage. No API calls. |
| components/coupons_management_modals/SuperadminBillingCouponsManagementRedemptionDrawer.tsx | Renders/orchestrates SuperadminBillingCouponsRedemptionDrawer within its owning Superadmin feature module; no direct backend implementation. |
| components/coupons_management_stats_bar/SuperadminBillingCouponsManagementStatsBar.tsx | Renders/orchestrates SuperadminBillingCouponsStatsBar within its owning Superadmin feature module; no direct backend implementation. |
| components/coupons_management_status_badge/SuperadminBillingCouponsManagementStatusBadge.tsx | Renders/orchestrates SuperadminBillingCouponsStatusBadge within its owning Superadmin feature module; no direct backend implementation. |
| components/coupons_management_table/SuperadminBillingCouponsManagementTable.tsx | Renders/orchestrates SuperadminBillingCouponsTable within its owning Superadmin feature module; no direct backend implementation. |
| components/coupons_management_table/SuperadminBillingCouponsManagementTableRow.tsx | Renders/orchestrates SuperadminBillingCouponsTableRow within its owning Superadmin feature module; no direct backend implementation. |

## 3. Navigation Contract & User Flows

### Route identity evidence

- Leaf route-entry directory: `/frontend_superadmin/superadmin_billing/billing_coupons_management/` (filesystem-derived from this ZIP).
- Leaf entry file present: `page.tsx` = `present`.
- Configured parent/compatibility route value: `/frontend_superadmin/superadmin_billing/billing_coupons_management`.
- Where a parent route shim exists, its redirect and query forwarding are governed by the actual `page.tsx` implementation and the route regression tests; this text does not define a new alias.
- API endpoint paths listed in Section 4 are backend request URLs, not browser page routes.
- Any route alias not evidenced by a route-entry file or the centralized URL config is `NOT_VERIFIED_IN_SCOPE`; retain existing behavior and do not invent routes.

### Navigation behavior source of truth

- Start with the route-entry files and the component tree imported by `page.tsx`.
- Use the feature-owned API operation and mutation inventories in Sections 4 and 6 to identify supported actions.
- Direct detail/add routes outside this leaf are not declared by this leaf contract. Existing Gym legacy route placement and System Ops ownership remain tracked contract exceptions.

## 4. API Contract & UI Data Requirements

### API-client callsites observed in source

The table below records `apiFetch` callsites from this leaf’s `api/` directory. A method shown as `OMITTED_AT_CALLSITE` was not explicitly supplied at the callsite; the host transport default is not verified from this role-only ZIP. Endpoint expressions and schema names are preserved from code, not inferred from backend conventions.

| Operation property | Method | Endpoint expression | Generic response data type | Runtime schema option | Idempotency key present | Source file |
| --- | --- | --- | --- | --- | --- | --- |
| `fetchCoupons` | `OMITTED_AT_CALLSITE` | ``${SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.LIST}${q}`` | `Coupon[]` | dataSchema | no / not evidenced in this call | `superadmin_billing_coupons_management.api.ts` |
| `createCoupon` | `"POST"` | `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.CREATE` | `Coupon` | dataSchema | yes | `superadmin_billing_coupons_management.api.ts` |
| `updateCoupon` | `"PATCH"` | `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.UPDATE(id)` | `Coupon` | dataSchema | yes | `superadmin_billing_coupons_management.api.ts` |
| `deleteCoupon` | `"DELETE"` | `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.DELETE(id)` | `void` | dataSchema | yes | `superadmin_billing_coupons_management.api.ts` |
| `restoreCoupon` | `"POST"` | `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.RESTORE(id)` | `Coupon` | dataSchema | yes | `superadmin_billing_coupons_management.api.ts` |
| `updateCouponStatus` | `"PATCH"` | `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.STATUS(id)` | `Coupon` | dataSchema | yes | `superadmin_billing_coupons_management.api.ts` |
| `fetchRedemptions` | `OMITTED_AT_CALLSITE` | `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.REDEMPTIONS(id)` | `RedemptionRecord[]` | dataSchema | no / not evidenced in this call | `superadmin_billing_coupons_management.api.ts` |

### Canonical URL configuration values observed in source

| Config symbol / property | Declared value |
| --- | --- |
| `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API[BASE]` | `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API_BASE` |
| `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API[LIST]` | `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API_BASE` |
| `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API[CREATE]` | `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API_BASE` |
| `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API[UPDATE]` | `(id: string) => `${SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API_BASE}/${encodeURIComponent(id)}`` |
| `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API[DELETE]` | `(id: string) => `${SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API_BASE}/${encodeURIComponent(id)}`` |
| `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API[RESTORE]` | `(id: string) => `${SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API_BASE}/${encodeURIComponent(id)}/restore`` |
| `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API[STATUS]` | `(id: string) => `${SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API_BASE}/${encodeURIComponent(id)}/status`` |
| `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API[REDEMPTIONS]` | `(id: string) => `${SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API_BASE}/${encodeURIComponent(id)}/redemptions`` |

### Route config and contract boundaries

- URL config file(s): `superadmin_billing_coupons_management.url_config.ts`.
- Configured `*_ROUTES.MAIN` value: `"/frontend_superadmin/superadmin_billing/billing_coupons_management"`.
- Response field shapes and mutation payloads are governed by the TypeScript/Zod schemas and function signatures in this leaf; values not declared there must not be invented.
- Public URL aliases/rewrites outside the supplied role tree and live backend behavior are `NOT_VERIFIED_IN_SCOPE`.

**Date contract:** coupon `expiryDate` is a validated `YYYY-MM-DD` local calendar date. The form accepts the current browser-local day (matching the date input minimum), rejects impossible dates and prior local days, and displays ISO timestamps through date-fns with the active EN/HI locale.


### v18 source-derived transport map

Expressions below reference the leaf URL configuration; no endpoint is inferred from a UI label. Runtime backend compatibility remains unverified.


| API source and line | Method | Endpoint expression | Runtime data schema |
|---|---|---|---|
| api/superadmin_billing_coupons_management.api.ts:24 | GET | `${SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.LIST}${q}` | Present |
| api/superadmin_billing_coupons_management.api.ts:33 | POST | SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.CREATE | Present |
| api/superadmin_billing_coupons_management.api.ts:48 | PATCH | SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.UPDATE(id) | Present |
| api/superadmin_billing_coupons_management.api.ts:55 | DELETE | SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.DELETE(id) | Present |
| api/superadmin_billing_coupons_management.api.ts:60 | POST | SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.RESTORE(id) | Present |
| api/superadmin_billing_coupons_management.api.ts:65 | PATCH | SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.STATUS(id) | Present |
| api/superadmin_billing_coupons_management.api.ts:71 | GET | SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.REDEMPTIONS(id) | Present |
| api/superadmin_billing_coupons_management_api_fetch.api.ts:11 | GET | url | See API wrapper validation |

Response types: `types/superadmin_billing_coupons_management.types.ts`, `types/superadmin_billing_coupons_management_coupon_edit_modal.types.ts`, `types/superadmin_billing_coupons_management_coupon_modal.types.ts`, `types/superadmin_billing_coupons_management_date_filter.types.ts`, `types/superadmin_billing_coupons_management_empty_state.types.ts`, `types/superadmin_billing_coupons_management_header.types.ts`, `types/superadmin_billing_coupons_management_mutation.types.ts`, `types/superadmin_billing_coupons_management_redemption_drawer.types.ts`, `types/superadmin_billing_coupons_management_stats_bar.types.ts`, `types/superadmin_billing_coupons_management_status_badge.types.ts`, `types/superadmin_billing_coupons_management_table.types.ts`, `types/superadmin_billing_coupons_management_table_row.types.ts`.

Validation schemas: `schemas/superadmin_billing_coupons_management_contract.schemas.ts`.


### Typed UI data-consumer evidence (v18)

The component-to-contract property map is recorded in `validation-evidence/ui-data-map.json` at delivery root. This leaf has 89 typed property reads with source and declaration line numbers. This is source linkage evidence; live API/OpenAPI and browser rendering remain separate checks.

## 5. Query Key Registry & Server State

### `api/superadmin_billing_coupons_management.query_keys.ts`

```typescript
/**
 * @description Central query-key registry for the owning feature.
 * @dependencies None.
 * @edge-case Query keys are the sole TanStack Query cache identity source for this feature.
 */

export const SUPERADMIN_BILLING_COUPONS_QUERY_KEYS = {
  all: ["superadmin_coupons"] as const,
  list: (params: unknown) => ["superadmin_coupons", "list", params] as const,
  redemptions: (id: string | null) => ["superadmin_coupons", "redemptions", id] as const,
} as const;
```

### `api/superadmin_billing_coupons_management.query_keys.ts`

```typescript
/**
 * @description Central query-key registry for the owning feature.
 * @dependencies None.
 * @edge-case Query keys are the sole TanStack Query cache identity source for this feature.
 */

export const SUPERADMIN_BILLING_COUPONS_QUERY_KEYS = {
  all: ["superadmin_coupons"] as const,
  list: (params: unknown) => ["superadmin_coupons", "list", params] as const,
  redemptions: (id: string | null) => ["superadmin_coupons", "redemptions", id] as const,
} as const;
```

The list query key includes request parameters. Successful mutations invalidate the owning feature query-key prefix and rely on the refetched response for all filter/page variants; no post-invalidation captured-key patch is applied.

## 6. Mutation Inventory & Lifecycle Operations

| Function | Method evidence | URL expression | Source file |
| --- | --- | --- | --- |
| `fetchCoupons` | `GET`; query parameters serialized with `URLSearchParams`; response `Coupon[]` | `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.LIST` + query string | `api/superadmin_billing_coupons_management.api.ts` |
| `createCoupon` | `POST`; JSON body; `Idempotency-Key`; response `Coupon` | `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.CREATE` | `api/superadmin_billing_coupons_management.api.ts` |
| `updateCoupon` | `PATCH`; JSON body; `Idempotency-Key`; response `Coupon` | `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.UPDATE(id)` | `api/superadmin_billing_coupons_management.api.ts` |
| `deleteCoupon` | `DELETE`; `Idempotency-Key`; response data `null` | `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.DELETE(id)` | `api/superadmin_billing_coupons_management.api.ts` |
| `restoreCoupon` | `POST`; `Idempotency-Key`; response `Coupon` | `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.RESTORE(id)` | `api/superadmin_billing_coupons_management.api.ts` |
| `updateCouponStatus` | `PATCH`; JSON status body; `Idempotency-Key`; response `Coupon` | `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.STATUS(id)` | `api/superadmin_billing_coupons_management.api.ts` |
| `fetchRedemptions` | `GET`; response `RedemptionRecord[]` | `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.REDEMPTIONS(id)` | `api/superadmin_billing_coupons_management.api.ts` |

**Mutation safety evidence:** all five write operations supply an idempotency key from the feature mutation hook. The shared mutation hook invalidates the feature query-key prefix after success; filter/page-specific list data is not patched from a captured query key. Server-side idempotency persistence/enforcement and live backend response semantics remain `NOT_VERIFIED` because the host implementation/backend DTO are not supplied.

## 7. Permissions and Role Rules

- Role scope: `frontend_superadmin` / Superadmin.
- Feature-specific permission constraints and forbidden operations are governed by `superadmin_billing_forbidden.md`; frontend checks do not replace backend authorization.

Backend authorization is authoritative. Any omitted host session/permission contract is an explicit integration dependency, not permission to infer a role or expose protected fields.

## 8. State Ownership & Architecture Flow

- Server state: TanStack Query where API-backed data is present.
- URL state: module URL/query state where present.
- UI-local state: component-local or module-owned store state only where documented.
- Mutation reconciliation: module query-key ownership and cache invalidation/update logic.

- **Actual feature root:** `superadmin_coupons`
- **Server state:** TanStack Query `useQuery` detected.
- **Zustand stores:** None detected.
- **Context files:** None detected.
- **Custom hooks:** `hooks/useSuperadminBillingCouponsManagementMutation.ts`, `hooks/useSuperadminBillingCouponsManagementMutations.ts`, `hooks/useSuperadminBillingCouponsManagementCouponRedemptions.ts`, `hooks/useSuperadminBillingCouponsManagement.ts`
- **URL state:** Feature-local `useSuperadminBillingCouponsManagementUrlState` owns query-string state and preserves unrelated query keys.
- **Observed query keys:** `api/superadmin_billing_coupons_management.query_keys.ts`

### Files observed in state ownership

| State file | Observed role |
| --- | --- |
| state/SuperadminBillingCouponsManagementGitkeep | Module-local state artifact; semantics must be confirmed from its exports before changes. |

Server data is expected to remain under the existing TanStack Query integration; the structural move does not change state ownership behavior.

## 9. Offline, Loading, Empty, and Error States

_No matching implementation evidence found in the supplied sub-module. This is `NOT_VERIFIED`, not proof that the behavior is absent._

The current source scan does not establish a complete offline/reconnect contract. Do not claim offline support from retry handlers alone. If reconnect reconciliation is a product requirement, record it as `CONTRACT_INCOMPLETE` until a verified backend/client contract is supplied.

## 10. Security and PII Rules (Data Masking & Guards)

### Existing forbidden-pattern contract

# Forbidden Patterns for `superadmin/coupons`

To maintain extreme isolation and enterprise-grade architecture in this module, the following are strictly forbidden:

1. **No Mixed UI and Logic:** Do not mix `useEffect` or state hooks inside UI components. All heavy logic MUST reside in the adjacent custom hook.
2. **No Relative Imports:** Never use `./` or `../../` in any file. Always use absolute paths starting with `@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/...`.
3. **No Barrel Files:** Do not create `index.ts` files. Import files directly.
4. **No Direct `window.confirm`:** Use a customized `ConfirmationDrawer` or `Modal`.
5. **No Context for Async Data:** Do not use React Context for API/server data. Keep server state in TanStack Query; use module-scoped Zustand only for UI/client state.
6. **No Arbitrary Tailwind Values:** Do not use values like `bg-[#123456]` or `p-[15px]`. Use design system tokens (`bg-card`, `p-4`).
7. **No Hardcoded Toasts from UI:** UI components should not intercept API errors to show toasts; let the API interceptor or Zustand store handle notifications and state updates.
8. **No Localized API Calls:** UI components should never call `apiFetch` directly. They must trigger actions in custom hooks or stores.

## Module-Specific Forbidden Baseline (Rule 40)

- Do not place feature mock data outside this module.
- Do not create duplicate global mock handlers for this module.
- Do not create role-wide business components, stores, APIs, schemas, or utilities for this module.
- Do not import sibling feature business logic; only approved global infrastructure is allowed.
- Do not bypass the module URL config, runtime validation, query-key ownership, cache invalidation, or mutation idempotency requirements.
- Do not hardcode feature UI copy, business status labels, currency symbols, raw theme colors, or arbitrary Tailwind values.

### Implementation evidence scan

| File | Line | Source evidence |
| --- | --- | --- |
| api/superadmin_billing_coupons_management.api.ts | 36 | headers: { 'Idempotency-Key': idempotencyKey }, |
| api/superadmin_billing_coupons_management.api.ts | 51 | headers: { 'Idempotency-Key': idempotencyKey }, |
| api/superadmin_billing_coupons_management.api.ts | 58 | headers: { 'Idempotency-Key': idempotencyKey }, |
| api/superadmin_billing_coupons_management.api.ts | 63 | headers: { 'Idempotency-Key': idempotencyKey }, |
| api/superadmin_billing_coupons_management.api.ts | 68 | headers: { 'Idempotency-Key': idempotencyKey }, |
| components/coupons_management_forms_and_filters/SuperadminBillingCouponsManagementDateFilterDropdown.tsx | 31 | * Invariants: Visual styling consumes approved semantic tokens and the component remains below the documented size ceiling. |
| not-found.tsx | 13 | * @description Renders the module-local 404 state using semantic design tokens and the owning URL config. |

The RBG1 operation changed file locations and import specifiers, not payload schemas or endpoint literals. A clean security assessment is not claimed until RBG2/RBG3 verify storage, logging, authorization boundaries, mutation keys and user-safe error handling.

## 11. Accessibility Requirements (A11y)


### Canonical theme and responsive contract

The authoritative exact token inventory for this leaf is [`superadmin_billing_coupons_management_theme_contract.md`](superadmin_billing_coupons_management_theme_contract.md). Do not copy or redefine global token mappings here. The global token source (`globals.css` and Tailwind `@theme inline`) is host-owned and not included in this role ZIP, so token definition/mapping existence remains `NOT_VERIFIED_IN_SCOPE`.

Implement focus indicators, keyboard support, semantic labels, sufficient contrast, responsive collapse, and reduced-motion-safe transitions according to `WEB_FRONTEND_UI_UX_DESIGN.md` and the architecture document. Source-level findings are listed in the RBG3 checkpoint; live browser accessibility behavior remains `DEFERRED_TO_HOST_RUNTIME`.

## 12. Background Tasks & Realtime Events

_No matching implementation evidence found in the supplied sub-module. This is `NOT_VERIFIED`, not proof that the behavior is absent._

No background-task contract is inferred from a token match alone. The supplied frontend source may consume real-time host capabilities, but event lifecycle, cleanup, retry and authorization require explicit evidence before behavior changes.

## 13. Feature Flags & Tenant Settings

_No matching implementation evidence found in the supplied sub-module. This is `NOT_VERIFIED`, not proof that the behavior is absent._

If no flag source is found, that means the provided module source did not expose a flag declaration; it does not prove that the product has no host-managed flag system. Flag semantics are `NOT_VERIFIED` unless documented in the master contract or typed configuration.

## 14. Cache Invalidation & Consistency

| File | Line | Source evidence |
| --- | --- | --- |
| hooks/useSuperadminBillingCouponsManagement.ts | 78 | queryClient.setQueryData(queryKey, (previous: typeof fetchRes \| undefined) => { |
| hooks/useSuperadminBillingCouponsManagementMutation.ts | 44 | await queryClient.invalidateQueries({ queryKey: SUPERADMIN_BILLING_COUPONS_QUERY_KEYS.all }); |
| tests/hooks/useSuperadminBillingCouponsManagementMutation.test.tsx | 21 | const invalidateQueries = vi.spyOn(client, 'invalidateQueries').mockResolvedValue(undefined); |
| tests/hooks/useSuperadminBillingCouponsManagementMutation.test.tsx | 25 | return { result, invalidateQueries, onSuccess }; |
| tests/hooks/useSuperadminBillingCouponsManagementMutation.test.tsx | 29 | const { result, invalidateQueries, onSuccess } = setup(); |
| tests/hooks/useSuperadminBillingCouponsManagementMutation.test.tsx | 34 | expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: SUPERADMIN_BILLING_COUPONS_QUERY_KEYS.all }); |

The shared mutation hook invalidates the full Coupons query-key prefix. Mutation handlers no longer patch a captured filtered/page cache entry; the refetched response is authoritative. Server-side idempotency enforcement remains `NOT_VERIFIED`.

## 15. Migration, Rollback & Edge Cases (AI Warnings)

**Frontend route ownership:** the route entry is physically owned by `superadmin_billing/billing_coupons_management/page.tsx` and resolves to `/frontend_superadmin/superadmin_billing/billing_coupons_management`. Alias-only page files are not duplicated. Historical compatibility redirects are not specified because the original route-preservation evidence was not included in the supplied archive; compare this physical route with the host route registry before adding a redirect. The current physical route matrix is in `INTEGRATION_GUIDE.md`. Host redirect/API collision checks remain `DEFERRED_TO_HOST_RUNTIME`.

**API/data migration:** no backend API endpoint or request/response contract was intentionally changed in this batch. No database migration evidence is included in the supplied frontend ZIP.

**Source rollback:** restore the pre-RBG1 source snapshot/previous `frontend-superadmin-v4-fix.zip` if the migration must be reverted, including the import graph and directory tree as one unit. Do not roll back only the route shims or only the moved components.

## 16. Test Coverage Map & Quality Gates

**Test files in leaf:** 12

- `tests/SuperadminBillingCouponsManagementBasic.test.tsx`
- `tests/constants/SuperadminBillingCouponsManagementConstants.test.ts`
- `tests/hooks/useSuperadminBillingCouponsManagement.test.ts`
- `tests/hooks/useSuperadminBillingCouponsManagementUrlState.test.ts`
- `tests/hooks/useSuperadminBillingCouponsManagementCouponRedemptions.test.tsx`
- `tests/hooks/useSuperadminBillingCouponsManagementMain.test.ts`
- `tests/hooks/useSuperadminBillingCouponsManagementMutation.test.tsx`
- `tests/hooks/useSuperadminBillingCouponsManagementMutations.test.tsx`
- `tests/utils/SuperadminBillingCouponsManagementDateRangeUtils.test.ts`
- `tests/utils/SuperadminBillingCouponsManagementDateUtils.test.ts`
- `tests/utils/SuperadminBillingCouponsManagementDiscountValueUtils.test.ts`
- `tests/utils/SuperadminBillingCouponsManagementFormatCurrency.test.ts`
- `tests/utils/SuperadminBillingCouponsManagementWhatsappReceiptFormatter.test.ts`

Tests are inventoried, not asserted to pass. Vitest/RTL execution and MSW scenario coverage are assigned to RBG3; host runtime and browser E2E remain separately reported as `DEFERRED_TO_HOST_RUNTIME` where unavailable.

## 17. Architecture Exceptions (ADRs)

No `// architecture-exception:` marker was found in this leaf during this static scan. This does not approve cross-feature adapter imports; the role-shell dependency placement is tracked as `BLOCKED_BY_SUPPLIED_CONTRACT` because host infrastructure is outside the ZIP.

The role-level layout/navigation dependencies remain visible in imports because the supplied ZIP does not include the host application tier. Their placement cannot be silently changed or fabricated; the corresponding dependency finding remains `BLOCKED_BY_SUPPLIED_CONTRACT` until the authorized host contract is resolved.


### v18 explicit infrastructure exceptions

- Dynamic virtual list position/height styles, when present, are generated from TanStack Virtual measured geometry. Semantic token classes still control colors, spacing and focus. Static inline business styling is not permitted.
- Static loading placeholders may use fixed positional keys because they are not reorderable server entities. Stable backend identifiers remain required for data rows.
- Form-library `register` attribute spreads target primitive HTML inputs; no blind business-component prop forwarding is allowed.
- Next.js active navigation shells may use a client boundary for `usePathname`; ownership and mutable business state remain inside the feature leaf.

## 18. Known Contract Gaps & Bug Log

| Finding | Severity | Known gap | Closure evidence required |
| --- | --- | --- | --- |
| SA-004 | P1 | URL config placement & exports | Resolved: `config/superadmin_billing_coupons_management.url_config.ts` exports only `_ROUTES` and `_API`. |
| SA-005 | P1 | Server-backed search debounce | Resolved: `hooks/useSuperadminBillingCouponsManagementSearchDebounce.ts` debounces search by 300ms. |
| B12-SPLIT | Info | Gate 3 / #11 (`92` total / `50` biz files) | **NO SPLIT:** list/stats/table, create/edit modals, and redemption history drawer all share the single `coupons` backend entity lifecycle, route `/frontend_superadmin/superadmin_billing/billing_coupons_management`, and query cache. |
| B12-REPAIRS | P0/P1 | Audit repairs applied | Synced `contracts/host-stubs.d.ts` **1:1** (`7/7`, down from `8`, removed unused `socket` & `formatters`, added `usePermissions`, `safeParse()`, `getVerifiedSessionUser`, `ConfirmOptions` `'default'`); typed `api_fetch.api.ts` with `ApiFetchOptions`; added `SuperadminBillingCouponsScope` (`scoped`, `scopedList`, `scopedRedemptions`) wired via `usePermissions().user` + scope-safe `placeholderData`; added `StatusCodes` + `UNSAFE_ERROR_PATTERN` masking in `FormApiErrors.ts`, `useCoupons`, `useMutation`, `CouponEditModal`; added `isMutating` re-entry guards in `useMutations`; added `parseSafeHttpUrl`/SSR/`.catch()` in `useUnsavedChangesGuard`; replaced `.superadmin-page-title` with `text-page-title font-bold`; added `useId()` `aria-labelledby`, `max-w-full` guards, `StatusCodes` in mock scenarios, EN/HI `module.name`; removed all 11 `as never` casts & added `5xx` masking, `scopedKey`, and HI rendering tests. |

All `7` endpoints are implemented in `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/` (`/api/v1/superadmin/saas-billing/coupons`). Live PostgreSQL/Redis, browser cookies/CSRF, and Playwright verification remain deferred (`DEFERRED_TO_HOST_RUNTIME`).

## 19. Rule Compliance Checklist (35+ Verification Items)

The following 35 checks describe the status at this RBG1 checkpoint. `NOT_VERIFIED` is intentionally distinct from `PASS`; the checklist must be refreshed after the later RBGs and final Section 43P gate.

| # | Control | Status | Evidence / next verification |
| --- | --- | --- | --- |
| 1 | Domain root quarantine | PASS | Root page is compatibility redirect; master trio retained. |
| 2 | Canonical leaf name | PASS | `coupons_management/` is the terminal feature leaf. |
| 3 | Canonical category names | PASS | Mapped to standard category directory names in migration manifest. |
| 4 | Centralized URL config location | PASS | config/superadmin_billing_coupons_management.url_config.ts |
| 5 | Feature documentation trio present | PASS | Generated under this leaf at RBG1. |
| 6 | Ambient host stubs present | PASS | Generated from normative architecture stub contract. |
| 7 | Import paths resolve inside supplied role ZIP | PASS | RBG1 AST rewrite report: 0 unresolved internal role aliases. |
| 8 | Relative import resolution | PASS | RBG1 AST rewrite report: 0 unresolved relative imports. |
| 9 | TypeScript/TSX parser syntax | PASS | RBG1 AST parser report: 0 parser diagnostics before route shim generation; post-swap recheck pending. |
| 10 | Legacy route entry preserved | PASS | Old filesystem route has a redirect shim. |
| 11 | Query-string preservation | PASS | Root shim appends all values from typed searchParams. |
| 12 | API endpoint strings unchanged | PASS | The migration changes import/path names only; endpoint constant content was copied verbatim. |
| 13 | API envelope contract | NOT_VERIFIED | Requires source-to-normative envelope/type verification in RBG2. |
| 14 | Mutation idempotency key lifecycle | NOT_VERIFIED | Requires operation-by-operation lifecycle audit in RBG2. |
| 15 | No guessed API endpoints or fields | PASS | No endpoint or DTO fields were introduced by the structural migration. |
| 16 | Query-key registry | NOT_VERIFIED | See exact registry evidence above; invalidation semantics audited in RBG2. |
| 17 | Mutation cache invalidation | NOT_VERIFIED | Evidence captured above; semantics not yet re-audited. |
| 18 | Mutable mock state | NOT_VERIFIED | Mutable scenario behavior is audited in RBG3. |
| 19 | Unit/component test adequacy | NOT_VERIFIED | Test files inventoried; execution and assertions are deferred to RBG3/host. |
| 20 | Standalone test harness | NOT_VERIFIED | Standalone bootstrap/harness verification remains in RBG3. |
| 21 | WCAG 2.2 AA keyboard behavior | NOT_VERIFIED | Dedicated accessibility audit remains in RBG3. |
| 22 | Semantic theme tokens | NOT_VERIFIED | Token parity/forbidden-value scan remains in RBG3. |
| 23 | Dark/light theme contrast | NOT_VERIFIED | Theme contract exists; runtime contrast verification remains in RBG3/host. |
| 24 | Responsive layout breakpoints | NOT_VERIFIED | Responsive verification remains in RBG3/host. |
| 25 | Loading/empty/error/recovery states | NOT_VERIFIED | Source docs excerpt recorded; control-by-control verification remains in RBG2/RBG3. |
| 26 | Localized EN/HI parity | NOT_VERIFIED | Locale files moved; exact key parity scan is scheduled for RBG4. |
| 27 | Component line ceilings | NOT_VERIFIED | Full file ceiling scan remains in RBG4. |
| 28 | Hook/store/schema/API line ceilings | NOT_VERIFIED | Full file ceiling scan remains in RBG4. |
| 29 | Barrel-file prohibition | NOT_VERIFIED | Full no-index recheck remains in RBG4. |
| 30 | No cross-feature business imports | BLOCKED_BY_SUPPLIED_CONTRACT | Role shell and navigation adapter placement conflicts with module isolation; do not invent host infrastructure. |
| 31 | External dependency budget | NOT_VERIFIED | Dependency-edge classification remains open under SA-003. |
| 32 | Security/PII storage rules | NOT_VERIFIED | Requires RBG2/RBG3 source audit; no security posture is inferred. |
| 33 | Functional closure of interactive controls | NOT_VERIFIED | Action trace in frozen inventory will be repaired/audited in RBG2/RBG3. |
| 34 | Performance/debounce budgets | NOT_VERIFIED | Coupon/Plans/Reports debounce fixes are RBG2. |
| 35 | Feature ZIP portability 8/8 | NOT_VERIFIED | Source leaf now has categories, docs and stubs; runtime/test portability still needs RBG3 and final gate. |

## 20. Standalone Run, Mock & Test Harness

**Canonical leaf path:** `src/app/frontend_superadmin/superadmin_billing/billing_coupons_management/` (archive-relative path: `frontend_superadmin/superadmin_billing/billing_coupons_management/`).

### Source-present standalone assets

| Artifact | Evidence / status |
| --- | --- |
| Vitest/RTL test source | `19` TypeScript/TSX test files are present; execution is `NOT_VERIFIED_IN_SCOPE` because the supplied archive has no host root package manifest, installed Vitest, or host TypeScript config. |
| Module-owned MSW handlers | `1` handler file(s) present in this leaf. |
| Module-owned fixtures/data | `1` fixture/data file(s) present in this leaf. |
| Harness wrapper | `tests/harness/SuperadminBillingCouponsManagementHarness.tsx` — local `NextIntlClientProvider` and `QueryClientProvider` wrapper. |
| Harness/bootstrap | `tests/harness/SuperadminBillingCouponsManagementHarnessBootstrap.ts` — registers the owning leaf's handlers and exposes start/reset/stop plus isolated QueryClient functions. |
| Scenario contract | `mocks/scenarios/superadmin_billing_coupons_management.scenarios.ts` — explicit ACTIVE, EMPTY, SERVER_500, TIMEOUT, UNAUTHORIZED response scenarios; ACTIVE/EMPTY payloads are passed from this leaf's fixtures rather than invented here. |
| Scenario regression tests | `1` focused file(s) under `tests/mocks/scenarios/`; source-authored, runner execution not verified. |
| Host stubs | `contracts/host-stubs.d.ts` is intended for isolated type compatibility only; it is not an implementation of host runtime services. |

### Endpoint and scenario selection

- **Primary configured API endpoint for the scenario harness:** `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API.BASE` in `config/superadmin_billing_coupons_management.url_config.ts`. The API literal remains owned by the config; do not hardcode a parallel copy in production modules.
- **Test scenario query:** append `?__mockScenario=ACTIVE`, `EMPTY`, `SERVER_500`, `TIMEOUT`, or `UNAUTHORIZED` to that configured endpoint when the feature's scenario handler is installed by the test server. The scenario override is a test/mock facility and does not modify the production API URL or assume the host has enabled runtime scenario toggles.
- **Role/auth fixture:** no host credentials or verified session-claim payload was supplied. Use the host's approved Superadmin test identity; do not invent credentials or treat the API-level 401 scenario as proof of all route-guard behavior.

### Host verification commands (not executed in this environment)

```bash
npm run test -- src/app/frontend_superadmin/superadmin_billing/billing_coupons_management/tests
npx tsc --noEmit
npm run lint
```

These commands require the target host project root, its locked dependencies and its real alias/provider configuration. Source parser/import checks are not substitutes for a semantic host typecheck or test execution.



### v18 isolated validation

The root `isolated-validation` adapter supplies documented host primitives for source tests only. It is not a production session/authentication implementation. Each leaf was also checked independently against its own `contracts/host-stubs.d.ts`; per-leaf results are in `validation-evidence/standalone-typechecks.json`.


Browser scenario entry: `tests/harness/SuperadminBillingCouponsManagementDevelopmentHarness.tsx`. The host serves mockServiceWorker.js; scenario overrides execute only original module handlers through MSW getResponse. Gyms Detail requires a fixture gymId prop.

## 21. Module Portability & Host Integration Guide

1. **Folder transfer:** copy `src/app/frontend_superadmin/superadmin_billing/billing_coupons_management/` as the autonomous leaf. Keep the role-domain master docs and any compatibility route shim in the containing archive when the documented route-preservation matrix requires them; do not pull sibling feature business code into this leaf.
2. **Core contracts:** provide the verified host API transport, auth/session and permission providers, logger/error-monitoring adapter, socket/display-value adapters where used, zero-business UI primitives, `next-intl` messages/provider, Tailwind semantic token mapping, and TanStack Query provider. `contracts/host-stubs.d.ts` is type-only and must not be mistaken for runtime implementations.
3. **Route and URL configuration:** preserve `config/superadmin_billing_coupons_management.url_config.ts` and the exported `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API` contract exactly. Confirm the host's route prefix and rewrite behavior against the route-preservation matrix; endpoint literals must not be rewritten by inference.
4. **Verification and mocks:** run the leaf tests, the focused mock scenario regression file, `npx tsc --noEmit`, lint and the owning Playwright E2E suite in the actual host. Confirm mutable fixture reset between tests and inspect all five scenario outcomes. Authenticated browser checks remain `DEFERRED_TO_HOST_RUNTIME` until a host base URL, approved storage state and browser runner exist.



### v18 external dependency manifest


| Approved host file |
|---|
| @/lib/api |
| @/components/ui/SearchableDropdown |
| @/hooks/useDateRangeSuffix |
| @/components/ui/Pagination |
| @/components/ui/Feedback/ConfirmProvider |
| @/lib/logger |

Deleting this leaf requires removing its route registration/navigation entry only; no sibling business source imports it. Framework libraries are pinned by the isolated validation lockfile.

## 22. Deliverables & Version History (8/8 Portability Score)

**Current version:** `5` (Superadmin frontend repair, RBG4 checkpoint, 2026-10-23). **Commit:** `not produced in this source-only environment`.

**Portability score:** `NOT_YET_VERIFIED`; target required by the normative architecture is **8/8** before final delivery. The following criteria must be evidenced at the final gate:

| Criterion | Current status |
| --- | --- |
| ZIP self-sufficiency and standalone compilation | `NOT_VERIFIED_IN_SCOPE` — host package manifest, root tsconfig and installed dependencies are not supplied. |
| Zero cross-module business imports | `BLOCKED_BY_SUPPLIED_CONTRACT` where the route/navigation/role-shell adapter boundary remains unresolved; see the dependency and route matrices. |
| Mock parity and scenario completeness | `SOURCE_ADDED; EXECUTION_NOT_VERIFIED` — fixture-backed ACTIVE/EMPTY plus SERVER_500, TIMEOUT and UNAUTHORIZED scenario handlers and tests are present; Vitest is unavailable here. |
| Standalone harness/bootstrap | `SOURCE_ADDED; EXECUTION_NOT_VERIFIED` — provider harness and module-owned MSW lifecycle bootstrap are present. |
| Theme-token integrity | `STATIC_SCAN_CLEAN_FOR_RAW_COLORS_AND_SEMANTIC_OPACITY`; host `globals.css` / `@theme inline` mapping remains `NOT_VERIFIED_IN_SCOPE`. |
| Loading/empty/error states and recovery | `SOURCE_AUDITED; HOST_VISUAL_VERIFICATION_DEFERRED` — verify each state and recovery interaction in host runtime. |
| Mutation idempotency and duplicate-action safety | `67/67` scoped state-changing call sites had `Idempotency-Key`; duplicate-action behavior still requires feature/host execution evidence. |
| Responsive breakpoints and no horizontal overflow | `DEFERRED_TO_HOST_RUNTIME` — static class inspection does not prove no overflow at required viewport widths. |


### Revision history

| Version/Batch | Date | Author | Change | Verification |
|---|---|---|---|---|
| RBG5 | 2026-12-17 | AI repair | Enforced Gate 1–8 Enterprise Audit & Rule 11 compliance: added runtime `ApiResponse` union schema validation and explicit `GET` methods; pruned dead query keys; added `keepPreviousData`, UUIDv4 `Idempotency-Key` helper, 4xx/5xx layered query error handling, and React Compiler `useWatch` in modals; added `SectionErrorBoundary`, `Metadata` in `page.tsx`, sanitized `error.tsx` logger; stripped all raw dark hex gradients and raw utility colors in favor of `globals.css` semantic tokens; added `<768px` responsive `MobileCardList`, `<caption class="sr-only">`, and `scope="col"` headers; synchronized EN/HI translations and expanded RTL + Playwright mobile viewport tests. | Verified via static hygiene scan, `i18n:merge`, ESLint (`--max-warnings=0`), Vitest, and `tsc --noEmit`. |
| RBG4 | 2026-10-23 | AI repair | Moved feature-owned constants/query-key/filter configuration into canonical leaf `config/`; normalized three debounce hook and test filenames; refreshed source dependency/state comments and version references. | Static path/import parse and source scans are clean; host typecheck, unit tests and browser runtime remain deferred. |
| RBG3 | 2026-10-23 | AI repair | Added module-local harness/bootstrap, fixture-backed five-scenario handlers/tests, accessibility/touch-target fixes and refreshed host-verification guidance. | Source parsing and static checks clean; runtime execution not verified. |
| RBG2 | 2026-10-23 | AI repair | Added server-search debounce, canonical URL config exports/placement, API envelope generic corrections, and localized feature-rollout error feedback. | Static source/import checks clean; host tests/runtime not verified. |
| RBG1 | 2026-10-23 | AI repair | Created autonomous leaf documentation trio, host stubs, preserved route compatibility shims and corrected local mock paths. | Structural/static checks clean for verified scope; Gym/System Ops route/ownership exceptions remain blocked by supplied contract. |

### Retained parent contract sections for detailed business context

The domain-level master documents remain authoritative for long-form user flows, existing API narratives, business edge cases, and module-specific constraints. The exact source excerpts incorporated above are from `superadmin_billing_features.md`; consult that master file before making changes where this leaf contract identifies a gap.


### RBG-04 local boundary isolation (v14)
Feature-local route suspense skeletons, error UI boundaries and Next.js error prop contracts are owned in this leaf rather than imported from `platform_shell_layout`. The root role layout remains responsible for global provider composition. New user-facing messages are stored in this leaf’s EN/HI locale files.

### v18 source repair record

Canonical schema/type/constant casing and imports, error-message privacy, explicit cache reconciliation, early-return rendering and standalone host contracts were repaired where applicable. Root evidence records executed checks and outstanding release verification; no 8/8 runtime score is claimed.

### Backend Parity Note (Unit 11 — 2026-12-23)

- All `7` endpoints live in `backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management` (`/api/v1/superadmin/saas-billing/coupons`).
- Forward additive migration `1766478460000` adds immutable `platform_saas_coupon_redemptions` (`BIGINT` minor units, named FKs).
- Enum mapping handles `FLAT↔EXACT`, `PERCENT↔PERCENTAGE`, `DISABLED↔INACTIVE`, and derived `EXPIRED`/`DEPLETED` without rewriting applied migration `1766477380000`.
- All `5` mutations enforce `Idempotency-Key` + `UnitOfWork` + `events_outbox` + `audit_logs` + `extractReturningRows<T>()`.

