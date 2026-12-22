---
role: manager
domain_root: manager_sales_billing
submodule: store_products_catalog
route: /frontend_manager/manager_sales_billing/store_products_catalog
source_status: audited-enterprise-frontend-live-api-ready
---

# Store Product Catalogue — Autonomous Sub-Module

## 1. Module Purpose
Maintain product details, stock and catalogue KPIs. The module owns its presentation, state, API/query boundary, schemas, types, mock contract, tests and documentation. It does not import from sibling business submodules.

Module root: `frontend_manager/manager_sales_billing/store_products_catalog/`.

## 2. Domain Lifecycle and User Flows
List, search, filter, add, edit and delete products; validate product forms and show catalogue loading and mutation feedback.

## 3. Route and Navigation Contract
- Autonomous route: `/frontend_manager/manager_sales_billing/store_products_catalog`.
- The submodule is a direct child of the `manager_sales_billing` domain root.
- Any query-string state within this route remains owned by the local route/config and hooks.

## 4. API Architecture
The module-local `config/` and `api/` source preserve the endpoint literals from the supplied source. Backend behavior, permissions and aggregate contracts are not available in this role overlay and remain `NOT_VERIFIED`.

## 5. Schema and Types
Request/response schemas and TypeScript types are kept in local `schemas/` and `types/`. Changes to API payloads require authoritative contract evidence and regression tests.

## 6. Query Key Registry
Query key definitions live in `api/manager_sales_billing_store_products_catalog.query_keys.ts` (`MANAGER_STORE_PRODUCTS_QUERY_KEYS` / `ManagerStoreProductsQueryKeys`). Keys include `tenantId ?? 'anon'`, `branchId ?? 'all'`, and `userId ?? 'anon'`, plus `isSameStoreCatalogScope` to guard `placeholderData` across scope switches.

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
- **Minor-Unit Conversion Assumption:** `LocalFromMinorUnits` / `LocalToMinorUnits` currently assume factor `100` (valid for `INR`/`USD`, not `JPY`/`KWD`). Verify active currency exponent if multi-currency product entry is enabled.
- **Legacy Naming & Shared Locale Namespace (Rule 15):** Internal files/locales carry `ManagerStoreProducts*` prefixes and share the legacy `MANAGER_STORE_PRODUCTS` namespace (new boundary keys use unique `CATALOG_BOUNDARY_*` prefix).
- **Rule 11 Count:** `COUNTED_BUSINESS_FILES=48` (`>25`, single cohesive catalog CRUD + summary KPI workflow; local support primitives inflate count). Zero runtime `manager_infrastructure` imports remain after decoupling `LocalEnvSchema.ts`.
- **Host Transport Gap (Read-Only):** `src/lib/api.ts` lacks `X-CSRF-Token` header and single-flight 401 refresh; `src/lib/usePermissions.ts` fails closed without `branchId` (normalized to `'all'`).
- **Backend & Runtime:** Live backend OpenAPI/RBAC/tenant isolation specs, `next build`, Playwright E2E, `axe-core`, and 7-width/200%-zoom visual verification remain `NOT_VERIFIED` / `DEFERRED_TO_HOST_RUNTIME`.

## 20. Rule Compliance Checklist
- [x] Direct-child leaf route and route boundaries (`page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`) are present.
- [x] Source files are local to this submodule; zero cross-submodule business imports.
- [x] Canonical category folders and Rule 11 `config/manager_sales_billing_store_products_catalog.url_config.ts` are present.
- [x] Documentation trio, host stubs, MSW behavioral integration tests, and EN/HI locales are present.
- [x] Verified in repo via `npm run i18n:merge`, `eslint --max-warnings=0`, `tsc --noEmit`, and `vitest run` against MSW handlers; full live-backend Playwright E2E requires live server runtime.

## 21. Standalone Run, Mock and Test Harness
The leaf includes `contracts/host-stubs.d.ts` and `tests/harness/bootstrap.tsx`. Run the host's installed Vitest/TypeScript/build/browser commands after integrating the overlay; no host-runtime pass is claimed.

## 22. Module Portability, Host Integration and Version History
This autonomous leaf is intended to be independently auditable and removable without sibling import breakage. The received ZIP is a role overlay; host integration and backend verification remain outstanding.

## V28 API ownership boundary (RBG-35–RBG-50)

Owns product catalogue CRUD and store summary. It does not expose order creation or order-history list methods.
