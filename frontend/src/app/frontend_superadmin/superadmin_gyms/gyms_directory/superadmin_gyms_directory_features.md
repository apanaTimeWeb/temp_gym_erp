---
feature: "superadmin_gyms_directory"
owner_role: "superadmin"
module_version: 18
api_contract_source: "web-zip-extraction"
last_verified_date: "2027-01-02"
last_verified_commit: "host-unavailable"
documentation_status: "v12-source-static-audited; host-runtime-deferred"
portability_score: "NOT_VERIFIED"
role: superadmin
domain: superadmin_gyms
submodule: gyms_directory
status: ACTIVE_SOURCE_GROUPING_VERIFIED
version: 18
---

# Superadmin Gyms Directory — Feature Map

## 1. Scope and Non-Scope (Module Purpose, System Context & Dependencies)

Tenant gym search, filters, onboarding, editing, status changes and confirmed deletion; the tenant resource is the shared lifecycle, and edit/onboard modals are internal views. Superadmins use this workspace within the existing server-provided role scope. Components, contracts, API calls, query state, mocks and tests remain owned by this leaf. Backend permission enforcement and host runtime integration are outside this source-only evidence boundary.

## 2. Screen Inventory & Component Responsibility Map
Source leaf: `frontend_superadmin/superadmin_gyms/gyms_directory/`. Relevant screens and flows are implemented by local components in `components/`. Next.js route entries are separate under `frontend_superadmin/superadmin_gyms/`; category names never enter public URLs.


### v18 physical component inventory


| Owned component | Source responsibility |
|---|---|
| components/SuperadminGymsDirectoryAddGymForm.tsx | Renders/orchestrates SuperadminGymsAddGymForm within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminGymsDirectoryCalendar.tsx | Renders/orchestrates SuperadminGymsCalendar within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminGymsDirectoryEmptyState.tsx | Renders/orchestrates SuperadminGymsEmptyState within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminGymsDirectoryErrorBoundary.tsx | Feature-local recoverable render error boundary for gyms_directory. |
| components/SuperadminGymsDirectoryGymDeleteModal.tsx | Renders/orchestrates SuperadminGymsGymDeleteModal within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminGymsDirectoryGymEditModal.tsx | Renders/orchestrates SuperadminGymsGymEditModal within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminGymsDirectoryGymWhatsappModal.tsx | Renders/orchestrates SuperadminGymsGymWhatsappModal within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminGymsDirectoryMain.tsx | Renders and orchestrates SuperadminGymsMain for the owning Superadmin feature module; presentation stays free of direct API calls. |
| components/SuperadminGymsDirectoryPageSuspenseSkeleton.tsx | Feature-local route loading skeleton for gyms_directory, with no sibling-module dependencies. |
| components/SuperadminGymsDirectoryRouteView.tsx | Keeps the legacy query route, but transfers detail ownership to the canonical [id] route. |
| components/SuperadminGymsDirectoryTable.tsx | Renders/orchestrates SuperadminGymsTable within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminGymsDirectoryTableSortIcon.tsx | Renders/orchestrates SuperadminGymsTableSortIcon within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminGymsDirectoryToolbar.tsx | Renders/orchestrates SuperadminGymsToolbar within its owning Superadmin feature module; no direct backend implementation. |

## 3. Navigation Contract & User Flows
`Gyms` is one primary domain. Directory and Detail are secondary destinations under `superadmin_gyms/`. Original `/superadmin/gyms` public URLs remain host-owned compatibility contracts; the supplied ZIP does not include the host rewrite configuration. Internal feature navigation now uses the canonical directory/detail pages. No new public route or backend endpoint is inferred from the physical source folder.

## 4. API Contract & UI Data Requirements
Directory-facing API clients are local in `api/superadmin_gyms_directory.api.ts` and `api/superadmin_gyms_directory_business_controls.api.ts`; all endpoint strings and payload contracts are read from those source files and the leaf's URL config. Do not invent undocumented API fields/endpoints. Detail APIs are local to `../gyms_detail/api/` and must not be imported by this leaf.


### v18 source-derived transport map

Expressions below reference the leaf URL configuration; no endpoint is inferred from a UI label. Runtime backend compatibility remains unverified.


| API source and line | Method | Endpoint expression | Runtime data schema |
|---|---|---|---|
| api/superadmin_gyms_directory.api.ts:20 | GET | `${SUPERADMIN_GYMS_MANAGEMENT_API.BASE}${query}` | Present |
| api/superadmin_gyms_directory.api.ts:22 | GET | SUPERADMIN_GYMS_MANAGEMENT_API.BY_ID(gymId) | Present |
| api/superadmin_gyms_directory.api.ts:23 | GET | SUPERADMIN_GYMS_MANAGEMENT_API.SUBSCRIPTION_PLANS | Present |
| api/superadmin_gyms_directory.api.ts:24 | GET | SUPERADMIN_GYMS_MANAGEMENT_API.STATS | Present |
| api/superadmin_gyms_directory.api.ts:25 | POST | SUPERADMIN_GYMS_MANAGEMENT_API.BASE | Present |
| api/superadmin_gyms_directory.api.ts:28 | PATCH | SUPERADMIN_GYMS_MANAGEMENT_API.BY_ID(gymId) | Present |
| api/superadmin_gyms_directory.api.ts:31 | PATCH | SUPERADMIN_GYMS_MANAGEMENT_API.STATUS(gymId) | Present |
| api/superadmin_gyms_directory.api.ts:34 | POST | SUPERADMIN_GYMS_MANAGEMENT_API.IMPERSONATE_GYM(gymId) | Present |
| api/superadmin_gyms_directory.api.ts:37 | DELETE | SUPERADMIN_GYMS_MANAGEMENT_API.BY_ID(gymId) | Present |
| api/superadmin_gyms_directory.api.ts:40 | POST | SUPERADMIN_GYMS_MANAGEMENT_API.EMAIL_OWNER(gymId) | Present |
| api/superadmin_gyms_directory.api.ts:45 | GET | `${SUPERADMIN_GYMS_MANAGEMENT_API.EXPORT}${query}` | Present |
| api/superadmin_gyms_directory.api.ts:47 | POST | SUPERADMIN_GYMS_MANAGEMENT_API.PROVISION | Present |
| api/superadmin_gyms_directory.api.ts:50 | POST | SUPERADMIN_GYMS_MANAGEMENT_API.GHOST_LOGIN.EXIT_GHOST_LOGIN_PROXY | Present |
| api/superadmin_gyms_directory.api.ts:53 | POST | SUPERADMIN_GYMS_MANAGEMENT_API.GHOST_LOGIN.SET_COOKIE_PROXY | Present |
| api/superadmin_gyms_directory_business_controls.api.ts:12 | GET | `${SUPERADMIN_GYMS_MANAGEMENT_API.BUSINESS_CONTROLS.BACKEND_API.BASE}${query}` | Present |
| api/superadmin_gyms_directory_business_controls.api.ts:20 | POST | SUPERADMIN_GYMS_MANAGEMENT_API.BUSINESS_CONTROLS.BACKEND_API.BASE | Present |

Response types: `types/superadmin_gyms_directory.types.ts`, `types/superadmin_gyms_directory_ghost_login.types.ts`, `types/superadmin_gyms_directory_plan.types.ts`, `types/superadmin_gyms_directory_store.types.ts`, `types/superadmin_gyms_directory_table.types.ts`, `types/superadmin_gyms_directory_table_sort_icon.types.ts`, `types/superadmin_gyms_directory_v1.types.ts`.

Validation schemas: `schemas/superadmin_gyms_directory.schemas.ts`, `schemas/superadmin_gyms_directory_aliases.schemas.ts`, `schemas/superadmin_gyms_directory_api.schemas.ts`, `schemas/superadmin_gyms_directory_contract.schemas.ts`, `schemas/superadmin_gyms_directory_plan_contract.schemas.ts`, `schemas/superadmin_gyms_directory_v1_contract.schemas.ts`, `schemas/superadmin_gyms_directory_validation.schemas.ts`.


### Typed UI data-consumer evidence (v18)

The component-to-contract property map is recorded in `validation-evidence/ui-data-map.json` at delivery root. This leaf has 122 typed property reads with source and declaration line numbers. This is source linkage evidence; live API/OpenAPI and browser rendering remain separate checks.

## 5. Query Key Registry & Server State
Directory query keys are declared in `api/superadmin_gyms_directory.query_keys.ts`. Preserve key names/cache identity and invalidation semantics; route and folder restructuring must not silently change them.

## 6. Mutation Inventory & Lifecycle Operations
Existing directory/onboarding mutation handlers remain in local hooks/API clients. Preserve current create/update/status/delete/bulk/export/owner-contact and impersonation workflows as evidenced by source; no business behavior change is intended by physical grouping.

## 7. Permissions and Role Rules
This is a Superadmin tenant-management capability. Keep existing session/role gates and backend authorization as authoritative. The physical folder move does not grant permissions or change any tenant boundary.

## 8. State Ownership & Architecture Flow
Server state uses the existing TanStack Query hooks/query keys owned by this leaf. Ghost Login UI state is transient and stores only the tenant identifier in an in-memory feature store; it does not persist or retain tenant/contact objects. Do not write business entities to browser storage. No host-shell consumer of client-side tenant context is present in this role bundle; any cross-navigation shell presentation contract remains `NOT_VERIFIED`.

## 9. Offline, Loading, Empty, and Error States
Preserve existing loading/error/retry/empty and mutation feedback paths implemented in the leaf. Runtime offline behavior requires the host runtime and is `DEFERRED_TO_HOST_RUNTIME` until exercised there.

## 10. Security and PII Rules (Data Masking & Guards)
Keep owner contact and tenant fields under existing masking, validation, permissions and server authorization rules. The Ghost Login state store retains only a transient tenant identifier; tenant payloads and contact fields are not persisted to `localStorage` or `sessionStorage`, and secrets are not exposed through telemetry.

## 11. Accessibility Requirements (A11y)
Preserve labels, semantic table markup, keyboard row/action navigation, dialog focus handling, visible focus and WCAG 2.2 AA behavior from the existing components. Browser axe/keyboard verification remains `DEFERRED_TO_HOST_RUNTIME`.

## 12. Background Tasks & Realtime Events
No new background task behavior is introduced by physical grouping. Existing export/onboarding request semantics must remain as implemented.

## 13. Feature Flags & Tenant Settings
Do not add or infer feature flags. Retain any existing flags/conditions evidenced in the leaf.

## 14. Cache Invalidation & Consistency
Mutation hooks must preserve the existing query invalidation/reconciliation behavior for directory query keys. No query key values were intentionally changed by the grouping work.

## 15. Migration, Rollback & Edge Cases (AI Warnings)
Directory implementation is now physically owned by this leaf. The old `gyms_management` implementation folder is not an active implementation owner; legacy route names are removed from this module tree and must be handled only through the host redirect matrix; no duplicate page implementation remains. Rollback means restoring source paths/imports from the manifest, not changing API contracts.

## 16. Test Coverage Map & Quality Gates
Local tests and harnesses live under `tests/`; MSW fixtures/handlers and scenarios live under `mocks/`. Static source checks passed, but Vitest execution requires the host's actual package manifest and test environment and remains `DEFERRED_TO_HOST_RUNTIME`.

## 17. Architecture Exceptions (ADRs)
The canonical physical layout places `superadmin_gyms/` directly under `frontend_superadmin/`, with `gyms_directory/` and `gyms_detail/` as peer terminal leaves. No artificial category parent or nested feature-bearing module is permitted.


### v18 explicit infrastructure exceptions

- Dynamic virtual list position/height styles, when present, are generated from TanStack Virtual measured geometry. Semantic token classes still control colors, spacing and focus. Static inline business styling is not permitted.
- Static loading placeholders may use fixed positional keys because they are not reorderable server entities. Stable backend identifiers remain required for data rows.
- Form-library `register` attribute spreads target primitive HTML inputs; no blind business-component prop forwarding is allowed.
- Next.js active navigation shells may use a client boundary for `usePathname`; ownership and mutable business state remain inside the feature leaf.

## 18. Known Contract Gaps & Bug Log
- **GATE 3 / #11 PENDING SUBMODULE SPLIT (P0):** `gyms_directory` currently contains **155 total files / 101 executable business files** (4× over the `>25` threshold) across **3 distinct operational workflows**: (1) Directory list/CRUD/actions/ghost-login, (2) Add/Provision Gym wizard (`AddGym*`, `VerhoeffValidators`, `useProvisionForm`), and (3) Tenant Edit/History Drawer/Service (`components/tenant/*`, non-canonical `services/` folder, `useTenantQueries`, `TenantDiff`). Formal split into sibling submodules under `superadmin_gyms/` requires explicit user approval (changes parent routes & `Y = 35` scope).
- **GATE 6 / #24 PASSWORD CLIPBOARD COPY:** `useSuperadminGymsDirectoryProvisionForm.ts:76` copies `temporaryPassword` via `navigator.clipboard.writeText(...)` — product/security review required before removing user-facing copy action.
- **GATE 2 / #05–#06 MISSING BACKEND ENDPOINTS:** `TenantService.getEvents` and `checkEmailExists` fail loudly because no backend endpoints are supplied; host rewrite/middleware configuration and backend-authoritative Gym status vocabulary remain `NOT_VERIFIED`.
- **GATE 8 / #29 REMAINING POLISH:** `AddGymForm.tsx` inline `<style>` uses 3 `!important` autofill overrides; `TableRow.tsx`, `AddGymForm.tsx`, `Main.tsx`, and `TenantEditModal.tsx` retain 13 arbitrary bracket classes (`w-[210px]`, `h-[calc(...)]`, `max-h-[85vh]`); modals/drawers mix `z-30`/`z-40`/`z-50` layering; hardcoded English UI strings exist in `AddGym*` and `Table.tsx` pending full localization migration.
- **GATE 5 / #18 QUERY SCOPE:** `superadmin_gyms_directory.query_keys.ts` now defines `SuperadminGymsDirectoryScope` + scoped builders; full migration of legacy `TENANT_QUERY_KEYS` (and removal of module-level `fallbackQueryClient`) is pending alongside the approved submodule split.
- **Host stubs (`contracts/host-stubs.d.ts`):** Synced **1:1** with real host `src/lib/*` (**7/7** infra contracts: `api` with `safeParse` & `getVerifiedSessionUser`, `logger`, `formatters` `maskSensitiveData` only, `usePermissions`, `ConfirmProvider` `'default'`, `SearchableDropdown`, `@/components/ui/*`).
- **Route boundaries:** Added localized `not-found.tsx` (`<h1>` `text-page-title`); added `max-w-full` skeleton guards on `loading.tsx`.

## 19. Rule Compliance Checklist (35+ Verification Items)
- [x] Directory source has local components, hooks, API, state, types, schemas, mocks, tests, URL config, host stubs and documentation trio.
- [x] Directory does not import sibling Detail business code in the static import graph.
- [x] Canonical route entries are physically owned by this module; public and prior internal aliases are documented in the host compatibility redirect matrix.
- [ ] Host semantic typecheck, Vitest and runtime URL execution: `DEFERRED_TO_HOST_RUNTIME`.

## 20. Standalone Run, Mock & Test Harness
The local `tests/` harness bootstraps the leaf's components and mocks. Run via the host's declared Vitest/React Testing Library commands after installing into the host project. Do not report test success without execution.


### v18 isolated validation

The root `isolated-validation` adapter supplies documented host primitives for source tests only. It is not a production session/authentication implementation. Each leaf was also checked independently against its own `contracts/host-stubs.d.ts`; per-leaf results are in `validation-evidence/standalone-typechecks.json`.


Browser scenario entry: `tests/harness/SuperadminGymsDirectoryDevelopmentHarness.tsx`. The host serves mockServiceWorker.js; scenario overrides execute only original module handlers through MSW getResponse. Gyms Detail requires a fixture gymId prop.

## 21. Module Portability & Host Integration Guide
The source leaf is physically self-contained for business code and includes `contracts/host-stubs.d.ts`. Its imports are statically resolved with zero cross-leaf business imports. Standalone semantic compile/test remains `DEFERRED_TO_HOST_RUNTIME` because host compiler/dependency configuration is not bundled.


### v18 external dependency manifest


| Approved host file |
|---|
| @/lib/api |
| @/components/ui/SearchableDropdown |
| @/lib/formatters |
| @/components/ui/CopyButton |
| @/components/ui/Pagination |
| @/lib/logger |
| @/components/ui/Feedback/ConfirmProvider |

Deleting this leaf requires removing its route registration/navigation entry only; no sibling business source imports it. Framework libraries are pinned by the isolated validation lockfile.

## 22. Deliverables & Version History (8/8 Portability Score)
Version 3 removes sessionStorage persistence of the Ghost Login tenant object and the cross-leaf shared storage key. The in-memory store now holds only the tenant identifier; the existing impersonation → cookie → navigation sequence remains unchanged. The host-shell cross-navigation presentation contract remains `NOT_VERIFIED` because no consumer is present in this role bundle. Version 2 records completion of physical source ownership under `gyms_directory/`, the local URL config and docs, and a route owner split preserving existing paths.


### RBG-04 local boundary isolation (v14)
Feature-local route suspense skeletons, error UI boundaries and Next.js error prop contracts are owned in this leaf rather than imported from `platform_shell_layout`. The root role layout remains responsible for global provider composition. New user-facing messages are stored in this leaf’s EN/HI locale files.

### V19-Audit

- Enforced Rule 11 in `config/superadmin_gyms_directory.url_config.ts` (`SUBSCRIPTION_PLANS: '/superadmin/gyms/plans'`, removed dead cross-submodule `GYM_DETAIL` and `MOCK_EXPORT_FILE` leak; wired `/superadmin/gyms/plans` in `src/lib/superadminMockHandlers.ts`).
- Fixed `react-hooks/rules-of-hooks` ESLint error in `useSuperadminGymsDirectoryGhostLoginWorkflow.ts` and `useSuperadminGymsDirectoryTenantQueries.ts` via unconditional `useContext(QueryClientContext)`, added `keepPreviousData` on paginated queries, added explicit `method: 'GET'` across read endpoints, and eliminated all ESLint warnings (`TenantService.ts`, `TableRowActions.tsx`, `TenantOverviewTab.tsx` PII `maskEmail`).
- Removed orphaned oversized `SuperadminGymsDirectoryMockTenantDb.ts` and `SuperadminGymsDirectorySeedTenants.ts`, extracted `saveColumnVisibility`, sanitized `error.tsx`, replaced magic HTTP numbers with `StatusCodes`, upgraded all UI components and constants to canonical semantic tokens with RTL logical sticky styles and `motion-safe:` animations, and added `375x812` mobile overflow check in `superadmin_gyms_e2e.spec.ts`.

### v18 source repair record

Canonical schema/type/constant casing and imports, error-message privacy, explicit cache reconciliation, early-return rendering and standalone host contracts were repaired where applicable. Root evidence records executed checks and outstanding release verification; no 8/8 runtime score is claimed.

## 23. Tenant Service & Endpoint Mapping Reference

The Gyms Directory frontend features a strict service layer abstraction (`services/SuperadminGymsDirectoryTenantService.ts`). UI components and custom React hooks consume only the service and hooks, never touching internal mock handlers directly.

| Service Function | HTTP Method | Endpoint | Request Body / Query Params | Expected Response | Description |
| :--- | :---: | :--- | :--- | :--- | :--- |
| `listTenants(params)` | `GET` | `/api/v1/superadmin/gyms` | Query: `?page=1&limit=20&search=...&status=...&planId=...&sortBy=...&sortOrder=...` | `ListResponse<Tenant>` | Retrieves paginated, sorted, and filtered list of tenants. |
| `getTenant(id)` | `GET` | `/api/v1/superadmin/gyms/:id` | None | `Tenant` | Fetches full single tenant details by ID. |
| `createTenant(payload, onProgress)` | `POST` | `/api/v1/superadmin/gyms/provision` | `CreateTenantInput` (`gymName`, `ownerName`, `adminEmail`, `phone`, `temporaryPassword`, `planId`, `memberCount`, `startType`, `trialDays`, `startDate`, `expiryDate`, `city`, `state`, `gstNumber`, `sendWelcomeEmail`) | `Tenant` | Initiates multi-step isolated tenant database provisioning with progress streaming (e.g. SSE / WebSocket / chunked transfer). |
| `updateTenant(id, payload)` | `PATCH` | `/api/v1/superadmin/gyms/:id` | Partial `UpdateTenantInput` (only changed fields, plus `statusChangeReason` / `statusChangeNote`) | `Tenant` | Updates specific tenant details. Logs a `TenantEvent`. |
| `changeAccessStatus(id, accessStatus, reason, note)` | `PATCH` | `/api/v1/superadmin/gyms/:id/access` | `{ accessStatus: 'ACTIVE' \| 'INACTIVE', reason: string, note?: string }` | `Tenant` | Activates or deactivates gym tenant access. Mandatory reason required. |
| `getEvents(tenantId, eventType)` | `GET` | `/api/v1/superadmin/gyms/:id/events` | Query: `?eventType=...` (optional filter) | `TenantEvent[]` | Returns audit timeline events for tenant, ordered newest first. |
| `deleteTenant(id, reason, note)` | `DELETE` | `/api/v1/superadmin/gyms/:id` | Body / Headers: `{ reason: string, note?: string }` | `{ success: boolean }` | Permanently deletes or archives tenant account after name confirmation. |
| `checkEmailExists(email)` | `GET` | `/api/v1/superadmin/gyms/check-email` | Query: `?email=...` | `{ exists: boolean }` | Checks for debounced email collision during onboarding. |
| `getPlans()` | `GET` | `/api/v1/superadmin/plans` | None | `Plan[]` | Retrieves the canonical SaaS plans master list. |

## 24. Backend Parity Note (Unit 20 Audit — 2026-12-23)

- **Aligned LIVE endpoints (`gyms-directory`):**
  - `GET /api/v1/superadmin/gyms/plans` added before `/:gymId`; returns `{ id, name, priceMonthly, currency }` with `ANNUAL` prices normalized `/ 12`.
  - `POST /api/v1/superadmin/gyms/:gymId/email` added (`@Idempotent()`, returns `200 {}`); durably queues `SUPERADMIN.GYM.OWNER_EMAIL_REQUESTED` via outbox without storing raw email/body PII in audit logs (never fakes SMTP send).
  - `PATCH /api/v1/superadmin/gyms/:gymId/status` accepts either combined FE `{ status }` OR explicit `{ accessStatus, subscriptionState }`.
  - `SuperadminGymMapper.toWire()` omits `null` optional strings (`city`, `state`, `address`, `postalCode`, `gstNumber`, `trialEndsAt`) so FE `TenantSchema` validates cleanly, and emits `gstin` alongside `gstNumber`.
  - `DELETE /api/v1/superadmin/gyms/:gymId` returns `{}` matching `SuperadminGymsEmptyResponseSchema`.
- **Honest Deferred Gaps (`Rule 81` / Wave 2D):**
  - `GET /api/v1/superadmin/gyms/export` returns `{ status: 'EXPORT_JOB_PENDING_WAVE_2D', queued: false }` with `X-Stub-Response: true` (NOT a fake CSV download URL).
  - `POST /api/v1/superadmin/gyms/:gymId/impersonate` returns `{ gymId, status: 'IMPERSONATION_LEDGER_PENDING', stub: true }` with `X-Stub-Response: true` (NOT a fake JWT).
  - `PATCH /:gymId`, `PATCH /:gymId/status`, `POST /provision`, and `DELETE /:gymId` accept `Idempotency-Key` headers but do not yet wire durable PG replay (only `POST /` and `POST /:gymId/email` enforce `IdempotencyService.executeOnce`).
  - Legacy `TenantService` section-23 paths (`/access`, `/events`, `/check-email`, `/superadmin/plans`) remain unbacked by `gyms-directory`.
- Unit 20 code-level audit refresh (`2026-12-28`): Added `/api/v1` prefix to all 10 `/superadmin/gyms*` `_API` entries in `url_config.ts` and `superadminMockHandlers.ts` (regex route matching, `400`/`404`, `limit<=100`, `totalPages=0`, removed fake `currentGyms[0]`/`'Iron Paradise'` fallbacks; `/auth/set-cookie` & `/auth/exit-ghost-login` preserved per central `auth-session`), migrated 17 `'sonner'` imports/mocks (11 source + 6 tests) to `@/lib/toast` (`host-stubs.d.ts` `5/7` core infrastructure families), added `ApiFailure.error` + `limit<=100` + `totalPages=0` in feature MSW handlers, and added `ResponseInterceptor` JSON + PII-free `?format=rag` BE contract test. Live PG, Redis, export worker, impersonation ledger, and browser execution remain `DEFERRED_TO_HOST_RUNTIME`.

### Audit & Deep Business-Logic Parity Repair (2027-01-02)
- **URL path-segment safety (`url_config.ts`):** added fail-closed `encodeSuperadminGymsPathSegment(id)` rejecting empty/whitespace/`.`/`..` across `DETAIL_LEAF`, `DETAIL`, `BY_ID`, `STATUS`, `IMPERSONATE_GYM`, and `EMAIL_OWNER` (+ regression test in `SuperadminGymsDirectoryRouteConfig.test.ts`).
- **Line ceilings & toast hygiene:** removed unused `ContractTenant` import in `SuperadminGymsDirectoryTenantService.ts`; trimmed redundant comment headers in `useSuperadminGymsDirectoryGymEditModal.ts` (`162L` → `<150L`); compacted `formValues` memo and added deterministic toast ID `'superadmin-gyms-edit-success'` in `useSuperadminGymsDirectoryTenantEditForm.ts` (`156L` → `<150L`).
- **Open Gaps:** `101` counted `.ts`/`.tsx` exec files (`>25`, large multi-tab directory + provision/edit/history/ghost-login workflows); BE `export`/`impersonate` stubs and legacy `TenantService` unbacked endpoints remain documented in §24; live Redis (`127.0.0.1:6379` down), browser/Playwright/EN↔HI visual checks remain `DEFERRED_TO_HOST_RUNTIME`.

### Gate 10 Re-Open Repair (2027-01-02)
- **Removed unbacked/unscoped `checkEmailExists` query (`useSuperadminGymsDirectoryProvisionForm.ts`, `AddGymCoreSection.tsx`, `AddGymForm.tsx`):** removed literal `queryKey: ['checkEmailExists', debouncedEmail]` calling `tenantService.checkEmailExists()` (which always throws because no backend `/check-email` endpoint exists). Server-side uniqueness runs on submit; `tenantService.checkEmailExists` remains fail-loud in the service contract for §24 documentation compatibility.
- **Removed plaintext credential copy (`Rule 24 [P0]`):** removed `handleCopyPassword` (`navigator.clipboard.writeText(temporaryPassword)`) and the password Copy button; preserved `Generate` and `Show/Hide password` with localized `aria-label`, `autoComplete="new-password"`, `aria-invalid`, and `aria-describedby`.
- **Retry-safe `Idempotency-Key` (`Rule 08`):** added optional `idempotencyKey` forwarding to `TenantService` (`createTenant`, `updateTenant`, `changeAccessStatus`, `deleteTenant`) and `useSuperadminGymsDirectoryTenantQueries`; wired intent-scoped ref maps in `useSuperadminGymsDirectoryProvisionForm` and `useSuperadminGymsDirectoryTenantEditForm` so retries reuse the same key and success clears/rotates it.
- **Guard, i18n & ceiling (`Rules 15, 21, 32`):** replaced bare `beforeunload` with `useSuperadminGymsDirectoryUnsavedChangesGuard`; localized provision hook toast/console strings and core section labels into EN/HI; compacted `SuperadminGymsDirectoryTenantService.ts` from `201L` to `<=200L`; added `aria-busy` + `motion-reduce:hidden` on `AddGymForm` submit button; added `tests/useSuperadminGymsDirectoryProvisionForm.test.tsx`.

