---
role: manager
domain_root: manager_store
submodule: store_order_management
route: /frontend_manager/manager_sales_billing/store_order_management
source_status: structurally-separated-source-host-runtime-not-verified
---

# Store Order Management — Autonomous Sub-Module

## 1. Module Purpose
Review orders, date filters, order detail rows and receipt actions. The module owns its order-history presentation, query boundary, schemas, order types, read-only mock contract, tests and documentation. It does not own catalogue CRUD or order creation, which remain in sibling leaves.

Module root: `frontend_manager/manager_sales_billing/store_order_management/`.

## 2. Domain Lifecycle and User Flows
List and filter placed orders; retain query-backed date/search/sort/page state; show transaction status and available receipt actions.

## 3. Route and Navigation Contract
- Autonomous route: `/frontend_manager/manager_sales_billing/store_order_management`.
- The submodule is a direct child of the `manager_store` domain root.
- Any query-string state within this route remains owned by the local route/config and hooks.

## 4. API Architecture
The module-local `config/` and `api/` source preserve the endpoint literals from the supplied source. Backend behavior, permissions and aggregate contracts are not available in this role overlay and remain `NOT_VERIFIED`.

## 5. Schema and Types
Request/response schemas and TypeScript types are kept in local `schemas/` and `types/`. Changes to API payloads require authoritative contract evidence and regression tests.

## 6. Query Key Registry
Query key definitions live in `api/manager_sales_billing_store_order_management.query_keys.ts` (`MANAGER_STORE_PRODUCTS_QUERY_KEYS` / `ManagerStoreProductsQueryKeys`). Keys include `tenantId ?? 'anon'`, `branchId ?? 'all'`, and `userId ?? 'anon'`, plus `isSameStoreOrderScope` to guard `placeholderData` across scope switches.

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
- **Legacy Naming & Dormant Store/Type Fields (Rule 15):** Migrated internal files still carry `ManagerStoreProducts*` prefixes (`useManagerStoreProductsLogic`, `ManagerStoreProductsFormatters`, `manager_store_products_{en,hi}.json`), and `useManagerStoreProductsUiStore` / `ManagerStoreProductsViewModel` still hold dormant catalog/POS fields plus `url_config.ts` holds extra catalog constants (only `fetchOrders` is called). Preserved until a coordinated rename migration.
- **Legacy Locale HTML-Entity Key:** `COPY_NO_PRODUCTS_FOUND_MATCHING_QUOT` (unused in order history) contains `&quot;`.
- **Rule 11 File Count:** `COUNTED_BUSINESS_FILES=32` (`>25`, single cohesive read-only order-history workflow — no split needed inside this leaf, though unused legacy store/form schemas inflate the count).
- **Residual Shared Infrastructure Imports:** `ManagerInfrastructureResponsiveTable` (asserted by presentation test), `ManagerEnvConfig`, `MANAGER_ITEMS_PER_PAGE`, `GYM_DETAILS`, `ManagerInfrastructureMockApiUrl`, `ManagerMocksTestProviders`, `managerMswServer`.
- **Host Transport Gap (Read-Only):** `src/lib/api.ts` lacks `X-CSRF-Token` header and single-flight 401 refresh; `src/lib/usePermissions.ts` fails closed without `branchId` (normalized to `'all'`).
- **Backend & Runtime:** Live backend OpenAPI/RBAC/tenant isolation specs, `next build`, Playwright E2E, `axe-core`, and 7-width/200%-zoom visual verification remain `NOT_VERIFIED` / `DEFERRED_TO_HOST_RUNTIME`.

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

Read-only order-history query. Order creation is owned by the POS leaf; catalogue CRUD and store summary are owned by the products-catalog leaf.

## Audit & Deep Business-Logic Parity Repair (2027-01-02)
- **Order Cancel / Return Lifecycle & Ceiling repairs (9 files):**
  - `config/manager_sales_billing_store_order_management.url_config.ts`: added fail-closed dot-segment guard on `PRODUCT_UPDATE`, `PRODUCT_DELETE`, `ORDER_CANCEL`, and `ORDER_RETURN`.
  - `api/manager_sales_billing_store_order_management.api.ts`: added standalone `cancelStoreOrder()` & `returnStoreOrder()` (+ `storeOrderLifecycleResponseSchema`), preserving `ManagerStoreProductsApi` ownership test (`fetchOrders`).
  - `components/ManagerStoreOrderManagementLifecycleModal.tsx`: removed direct `@/lib/api` import & hardcoded URL; added per-intent retry-safe `Idempotency-Key` ref; masked raw `err.message` leaks via `ManagerStoreOrderManagementDomainError` + `getManagerStoreOrderManagementErrorMessage`; localized all hardcoded English copy into EN/HI (`LIFECYCLE_*`); added Escape close, initial focus, `aria-describedby`, `aria-busy`, `disabled:cursor-not-allowed`, `motion-reduce:hidden`.
  - `components/ManagerStoreOrderManagementPrintReceipt.tsx`: extracted from `OrderTable.tsx` (`305L` → `<290L`, under `300L` ceiling) with `scope="col"`.
  - `components/ManagerStoreOrderManagementOrderTable.tsx`: added `scope="col"` on all 6 `<th>` headers, localized Cancel/Return button `aria-label` & `title`.
  - `tests/ManagerStoreOrderManagementLifecycleModal.test.tsx`: regression test for 500 masking, retry-safe `Idempotency-Key`, and dot-segment URL guards.
- **Open Gaps:** `29` counted `.ts`/`.tsx` exec files (`>25`, legacy dormant store/form schemas noted in §19); live Redis (`127.0.0.1:6379` down), browser/Playwright/EN↔HI checks remain `DEFERRED_TO_HOST_RUNTIME`.
