---
role: manager
domain_root: manager_store
submodule: store_point_of_sale
route: /frontend_manager/manager_sales_billing/store_point_of_sale
source_status: structurally-separated-source-host-runtime-not-verified
---

# Store Point of Sale — Autonomous Sub-Module

## 1. Module Purpose
Create sales transactions using a cart, payment method, and receipt/WhatsApp confirmation. The module owns its presentation, state, API/query boundary, schemas, types, mock contract, tests and documentation. It does not import from sibling business submodules.

Module root: `frontend_manager/manager_store/store_point_of_sale/`.

## 2. Domain Lifecycle and User Flows
Build a sale cart, adjust quantities, confirm and submit an order with idempotency protection, and preserve receipt/WhatsApp follow-up behavior.

## 3. Route and Navigation Contract
- Autonomous route: `/frontend_manager/manager_sales_billing/store_point_of_sale`.
- The submodule is a direct child of the `manager_store` domain root.
- Any query-string state within this route remains owned by the local route/config and hooks.

## 4. API Architecture
The module-local `config/` and `api/` source preserve the endpoint literals from the supplied source. Backend behavior, permissions and aggregate contracts are not available in this role overlay and remain `NOT_VERIFIED`.

## 5. Schema and Types
Request/response schemas and TypeScript types are kept in local `schemas/` and `types/`. Changes to API payloads require authoritative contract evidence and regression tests.

## 6. Query Key Registry
Query key definitions live in `api/manager_sales_billing_store_point_of_sale.query_keys.ts` (`MANAGER_STORE_PRODUCTS_QUERY_KEYS` / `ManagerStoreProductsQueryKeys`). Keys include `tenantId ?? 'anon'`, `branchId ?? 'all'`, and `userId ?? 'anon'`, plus `isSameStorePosScope` to guard `placeholderData` across scope switches.

## 7. Mutation Inventory
Only mutations present in the source API/hooks are represented. Client-side confirmation or visibility is not treated as server authorization.

## 8. Permissions and Role Rules
This is Manager role source. The ZIP does not contain backend authorization or tenant isolation enforcement, so server-side permission guarantees remain `NOT_VERIFIED`.

## 9. State Ownership
UI state and URL state are owned by this submodule. Query/cache state uses local query hooks. Sibling submodules must not import this module's state, hooks, fixtures or types.

## 10. Offline and Reconnect Behavior
Preserve the existing loading, retry and recovery behavior. Offline/reconnect guarantees have not been verified against a live backend.

## 11. Security and PII Rules
Do not place sensitive member/staff/contact data in URL parameters, logs or telemetry. Preserve input validation and do not infer backend permission guarantees from UI behavior.

## 12. Accessibility Requirements
Keep semantic controls, labelled inputs, keyboard access, focus-visible affordances, and clear loading/error/empty states. axe, keyboard, reduced-motion and 200% zoom checks require the host runtime and remain `NOT_VERIFIED`.

## 13. Background Tasks
No new scheduled/background task is introduced by this structural split. Existing automation behavior is represented only where source provides it.

## 14. Feature Flags
No new feature flags are invented. Existing flags and runtime configuration remain unchanged where present.

## 15. Cache Invalidation
Mutations retain the source invalidation intent and local query keys. Verify real API transaction consistency after host/backend integration.

## 16. Migration and Rollback
The previous multi-workflow leaf was separated into direct-child sibling leaves. This leaf contains its own code and support artifacts; sibling imports are prohibited. Rollback requires restoring the prior source snapshot and routes together.

## 17. Test Coverage Map
Workflow-focused test files are stored in `tests/`, with the leaf harness under `tests/harness/`. Host Vitest execution is `NOT_VERIFIED` because the host package manifest and dependencies were not part of the archive.

## 18. Architecture Exceptions
Dependencies that remain broad in the source copy are duplicated locally rather than imported from a sibling. Follow-up narrowing of any omnibus API/hooks must preserve behavior and cannot introduce cross-leaf imports.

## 19. Known Contract Gaps
- **Hardcoded Coupon Preview (`CONTRACT_CONFLICT` / `CONTRACT_MISSING`):** `ManagerStorePointOfSalePosModal.tsx` contains hardcoded preview coupons (`WELCOME10`, `FIT20`, `FLAT500`) that calculate a client-side discount preview (`finalTotal`) but are NOT sent to `POST /api/v1/manager/store/orders` (order submits full `orderTotal`). A visible `role="note"` disclaimer (`TEXT_COUPON_SERVER_PENDING`) is now rendered when applied until a verified server coupon validation contract is supplied.
- **Legacy Naming & Dormant Store/Config Fields (Rule 15):** Internal files/locales carry `ManagerStoreProducts*` prefixes; `url_config.ts` holds extra catalog constants (`fetchProducts` and `createOrder` are the only active API methods).
- **Rule 11 Count & Residual Infra:** `COUNTED_BUSINESS_FILES=35` (`>25`, single cohesive POS checkout workflow); residual `manager_infrastructure` imports remain for `ManagerEnvConfig`, `GYM_DETAILS`, `useManagerInfrastructureMounted`, `useManagerInfrastructureDialogFocusTrap`, and `useManagerInfrastructureUnsavedChangesGuard`.
- **Host Transport Gap (Read-Only):** `src/lib/api.ts` lacks `X-CSRF-Token` header and single-flight 401 refresh; `src/lib/usePermissions.ts` fails closed without `branchId` (normalized to `'all'`).
- **Backend & Runtime:** Live backend OpenAPI/RBAC/tenant isolation specs, `next build`, Playwright E2E, `axe-core`, and 7-width/200%-zoom/print visual verification remain `NOT_VERIFIED` / `DEFERRED_TO_HOST_RUNTIME`.

## 20. Rule Compliance Checklist
- [x] Direct-child leaf route and route boundaries are present.
- [x] Source files are local to this sibling; no business sibling imports are introduced.
- [x] Canonical category folders are present.
- [x] Documentation trio, host stubs and isolated test bootstrap are present.
- [ ] Host typecheck, test, build, browser and accessibility execution: `NOT_VERIFIED`.

## 21. Standalone Run, Mock and Test Harness
The leaf includes `contracts/host-stubs.d.ts` and `tests/harness/bootstrap.tsx`. Run the host's installed Vitest/TypeScript/build/browser commands after integrating the overlay; no host-runtime pass is claimed.

## 22. Module Portability, Host Integration and Version History
This autonomous leaf is intended to be independently auditable and removable without sibling import breakage. The received ZIP is a role overlay; host integration and backend verification remain outstanding.

## V28 API ownership boundary (RBG-35–RBG-50)

Owns product reads needed by checkout and order creation. The API client exposes only `fetchProducts` and `createOrder`.

## Audit & Deep Business-Logic Parity Repair (2027-01-02)
- **POS Modal apiFetch, Ceiling & i18n repairs (7 files):**
  - `config/manager_sales_billing_store_point_of_sale.url_config.ts`: added fail-closed dot-segment guard on `PRODUCT_UPDATE` & `PRODUCT_DELETE`.
  - `api/manager_sales_billing_store_point_of_sale.api.ts`: added standalone `validateStoreCoupon()` + `storeCouponValidationSchema` (keeping `ManagerStoreProductsApi` ownership keys exact `['createOrder', 'fetchProducts']`).
  - `components/ManagerStorePointOfSaleCouponSection.tsx`: extracted from `PosModal.tsx` (`312L` → `217L`, under `300L` ceiling) with localized GST labels, `aria-invalid`/`aria-describedby`, `aria-busy`, and `motion-reduce:hidden`.
  - `components/ManagerStorePointOfSalePosModal.tsx`: removed direct `@/lib/api` import & inline Zod schema; masked raw `err.message`/5xx errors via `ManagerStorePointOfSaleDomainError`; localized `TEXT_GST_SUMMARY`; added `motion-reduce:hidden` on submit spinner.
  - `locales/manager_store_products_{en,hi}.json`: added `TEXT_GST_LABEL`, `TEXT_GST_NONE`, `TEXT_GST_OPTION`, `TEXT_GST_SUMMARY`.
  - `tests/ManagerStorePointOfSaleCouponFlow.test.tsx`: regression test verifying 500/SQL error masking and dot-segment URL guards.
