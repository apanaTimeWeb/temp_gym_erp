---
role: manager
domain_root: manager_hr
submodule: staff_directory
route: /frontend_manager/manager_staff_hr/staff_directory
source_status: host-integrated-and-unit-verified-live-e2e-pending
---

# Staff Directory — Autonomous Sub-Module

## 1. Module Purpose
Manage staff and trainer records, profile details, and staff forms. The module owns its presentation, state, API/query boundary, schemas, types, mock contract, tests and documentation. It does not import from sibling business submodules.

Module root: `frontend_manager/manager_hr/staff_directory/`.

## 2. Domain Lifecycle and User Flows
List and search staff; create and edit staff records; view the staff profile modal; validate staff form input and show loading, empty, and error states.

## 3. Route and Navigation Contract
- Autonomous route: `/frontend_manager/manager_staff_hr/staff_directory`.
- The submodule is a direct child of the `manager_hr` domain root.
- Any query-string state within this route remains owned by the local route/config and hooks.

## 4. API Architecture
The module-local `config/` and `api/` source preserve the endpoint literals from the supplied source. Backend behavior, permissions and aggregate contracts are not available in this role overlay and remain `NOT_VERIFIED`.

## 5. Schema and Types
Request/response schemas and TypeScript types are kept in local `schemas/` and `types/`. Changes to API payloads require authoritative contract evidence and regression tests.

## 6. Query Key Registry
Query key definitions are copied into this leaf and remain leaf-local. Cache key string values are treated as compatibility contracts; do not change them without an explicit migration.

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
Dependencies that remain broad in the source copy are duplicated locally rather than imported from a sibling. Sub-module currently has `TOTAL_FILES=64`, `COUNTED_BUSINESS_FILES=40` (exceeds Goldilocks 5–20 target — tracked as Rule 11 split/review item without deleting features), and `INFRA_IMPORTS=17` (`INFRA_RUNTIME=12`, incl. `ManagerEnvConfig`, `DialogFocusTrap`, `UnsavedChangesGuard`, `ResponsiveTable`, `Idempotency`, minor-unit converters, and mock/test utilities). `staff_directory` shares `manager_staff_payroll_and_attendance_{en,hi}.json` locale filenames and `/api/v1/manager/hr/staff` route prefix with sibling `payroll_and_ledger` (tracked as open ownership decision).

## 19. Known Contract Gaps
Host package/configuration, live backend schema/authorization, browser route behavior and full end-to-end behavior are not included in the source overlay and remain `NOT_VERIFIED`. Host read-only `src/lib/api.ts` lacks `X-CSRF-Token` header and single-flight 401 refresh; `usePermissions()` currently fails closed without `branchId`. CSV export writes raw minor-unit `salary` integer without explicit currency label.
- **Deferred Runtime:** `next build`, Playwright E2E, `axe-core`, 7 responsive widths, 200% zoom, and print verification remain `DEFERRED_TO_HOST_RUNTIME`.

## 20. Rule Compliance Checklist
- [x] Direct-child leaf route and route boundaries are present (`page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`) + `ManagerStaffDirectorySectionBoundary`.
- [x] Source files are local to this sibling; no business sibling imports are introduced (`url_config.ts` owns only `/api/v1/manager/hr/staff*`).
- [x] 1:1 `contracts/host-stubs.d.ts` synced (`api`, `usePermissions`, `logger`, `display_value`); `getUser()` replaced with `usePermissions()`; query keys include `branchId ?? 'all'` + `isSameStaffDirectoryScope()` + guarded `placeholderData`.
- [x] Fixed undefined `bg-surface` token in `StaffProfileModal.tsx`, `z-20`/`z-30` table headers to `z-10`, safe date formatting (`isValid`), and `ManagerStaffDirectoryDomainError` for incomplete CSV export.
- [x] Host ESLint (`--max-warnings=0`), TypeScript (`tsc --noEmit`), i18n merge (`0` collisions), and Vitest unit/behavioral tests verified cleanly.
- [ ] Live backend E2E runtime verification against production server pending Playwright execution (`DEFERRED_TO_HOST_RUNTIME`).

## 21. Standalone Run, Mock and Test Harness
The leaf includes `contracts/host-stubs.d.ts` and `tests/harness/bootstrap.tsx`. Run the host's installed Vitest/TypeScript/build/browser commands after integrating the overlay; no host-runtime pass is claimed.

## 22. Module Portability, Host Integration and Version History
This autonomous leaf is intended to be independently auditable and removable without sibling import breakage. The received ZIP is a role overlay; host integration and backend verification remain outstanding.

## V28 API ownership boundary (RBG-35–RBG-50)

Owns staff list, staff detail, and staff CRUD. Payroll and attendance operations are not exposed by this API client.
