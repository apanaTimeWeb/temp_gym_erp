---
role: superadmin
domain: superadmin_system_ops
submodule: system_ops_backups
status: ACTIVE_SOURCE_GROUPING_VERIFIED
version: 18
feature: "superadmin_system_ops_backups"
owner_role: "superadmin"
module_version: 18
api_contract_source: "supplied Superadmin web ZIP; host API contract source unavailable"
last_verified_date: "2026-10-28"
last_verified_commit: "host-unavailable"
documentation_status: "v12-source-static-audited; host-runtime-deferred"
portability_score: "NOT_VERIFIED (host integration unavailable; target 8/8 pending)"
---

# Superadmin System Ops Backups — Feature Map

## 1. Scope and Non-Scope (Module Purpose, System Context & Dependencies)

Backup list, schedule updates and confirmed backup operations using the existing backup contract. Superadmins use this workspace within the existing server-provided role scope. Components, contracts, API calls, query state, mocks and tests remain owned by this leaf. Backend permission enforcement and host runtime integration are outside this source-only evidence boundary.

## 2. Screen Inventory & Component Responsibility Map
Canonical route entry: `frontend_superadmin/superadmin_system_ops/system_ops_backups/page.tsx`; feature implementation: `frontend_superadmin/superadmin_system_ops/system_ops_backups/`. The canonical route renders the leaf-owned view directly.


### v18 physical component inventory


| Owned component | Source responsibility |
|---|---|
| components/SuperadminSystemOpsBackupsEmptyState.tsx | Renders/orchestrates SuperadminSystemOpsBackupsEmptyState within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminSystemOpsBackupsErrorBoundary.tsx | Feature-local recoverable render error boundary for system_ops_backups. |
| components/SuperadminSystemOpsBackupsMain.tsx | Renders and orchestrates SuperadminSystemOpsBackupsMain for the owning Superadmin feature module; presentation stays free of direct API calls. |
| components/SuperadminSystemOpsBackupsPageSuspenseSkeleton.tsx | Feature-local route loading skeleton for system_ops_backups, with no sibling-module dependencies. |
| components/SuperadminSystemOpsBackupsRestoreModal.tsx | Renders/orchestrates SuperadminSystemOpsBackupsRestoreModal within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminSystemOpsBackupsScheduleModal.tsx | Renders/orchestrates SuperadminSystemOpsBackupsScheduleModal within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminSystemOpsBackupsTable.tsx | Renders/orchestrates SuperadminSystemOpsBackupsTable within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminSystemOpsBackupsTriggerModal.tsx | Renders/orchestrates SuperadminSystemOpsBackupsTriggerModal within its owning Superadmin feature module; no direct backend implementation. |

## 3. Navigation Contract & User Flows
Overview links use the canonical leaf route. The old `?view=backups` entry and prior physical route remain as compatibility facades that redirect to the canonical leaf.

## 4. API Contract & UI Data Requirements
Observed API contracts are owned in the leaf URL config `config/superadmin_system_ops_backups.url_config.ts`: `/superadmin/system-ops/backups`, `/schedule`, `/trigger`, `/{id}/download`, `/{id}/restore`, and `/health`. This RBG changes no endpoint, payload or response schema.


### v18 source-derived transport map

Expressions below reference the leaf URL configuration; no endpoint is inferred from a UI label. Runtime backend compatibility remains unverified.


| API source and line | Method | Endpoint expression | Runtime data schema |
|---|---|---|---|
| api/superadmin_system_ops_backups.api.ts:16 | GET | `${SUPERADMIN_SYSTEM_OPS_BACKUPS_API.BASE}${query}` | Present |
| api/superadmin_system_ops_backups.api.ts:26 | POST | SUPERADMIN_SYSTEM_OPS_BACKUPS_API.TRIGGER | Present |
| api/superadmin_system_ops_backups.api.ts:35 | POST | SUPERADMIN_SYSTEM_OPS_BACKUPS_API.RESTORE(id) | Present |
| api/superadmin_system_ops_backups.api.ts:39 | GET | SUPERADMIN_SYSTEM_OPS_BACKUPS_API.DOWNLOAD(id) | Present |
| api/superadmin_system_ops_backups.api.ts:43 | GET | SUPERADMIN_SYSTEM_OPS_BACKUPS_API.SCHEDULE | Present |
| api/superadmin_system_ops_backups.api.ts:49 | PATCH | SUPERADMIN_SYSTEM_OPS_BACKUPS_API.SCHEDULE | Present |
| api/superadmin_system_ops_backups_api_fetch.api.ts:11 | GET | url | See API wrapper validation |
| api/superadmin_system_ops_backups_health.api.ts:13 | GET | SUPERADMIN_SYSTEM_OPS_BACKUPS_HEALTH.BACKEND_API.BASE | Present |

Response types: `types/superadmin_system_ops_backups.types.ts`, `types/superadmin_system_ops_backups_next_error_props.types.ts`, `types/superadmin_system_ops_backups_restore_modal.types.ts`, `types/superadmin_system_ops_backups_schedule.types.ts`, `types/superadmin_system_ops_backups_schedule_modal.types.ts`, `types/superadmin_system_ops_backups_table.types.ts`, `types/superadmin_system_ops_backups_trigger_modal.types.ts`, `types/superadmin_system_ops_backups_v1.types.ts`.

Validation schemas: `schemas/superadmin_system_ops_backups.schemas.ts`, `schemas/superadmin_system_ops_backups_api.schemas.ts`, `schemas/superadmin_system_ops_backups_api_response.schema.ts`, `schemas/superadmin_system_ops_backups_schedule.schemas.ts`, `schemas/superadmin_system_ops_backups_v1.schemas.ts`, `schemas/superadmin_system_ops_backups_v1_response.schemas.ts`.


### Typed UI data-consumer evidence (v18)

The component-to-contract property map is recorded in `validation-evidence/ui-data-map.json` at delivery root. This leaf has 32 typed property reads with source and declaration line numbers. This is source linkage evidence; live API/OpenAPI and browser rendering remain separate checks.

## 5. Query Key Registry & Server State
Backup query keys live in `api/superadmin_system_ops_backups.query_keys.ts` (`SUPERADMIN_BACKUPS_QUERY_KEYS`). Existing `all`, `list`, `health`, and `schedule` shapes remain intact for compatibility, while runtime hooks use session-scoped `scopedAll(scope)`, `scopedList(scope, params)`, and `scopedSchedule(scope)` derived from `usePermissions().user` (`tenantId:role:userId`).

## 6. Mutation Inventory & Lifecycle Operations
Existing schedule, trigger, restore and download actions remain wired through their original view-model and API clients. This RBG only relocates presentation files.

## 7. Permissions and Role Rules
Existing superadmin session/authorization gates remain unchanged. No permission or role policy is added or weakened by this grouping change.

## 8. State Ownership & Architecture Flow
The leaf-owned backup view-model and TanStack Query hooks remain authoritative for this capability. No server state is duplicated across sibling leaves.

## 9. Offline, Loading, Empty, and Error States
Existing loading, error, retry and empty states remain in the relocated presentation components. Integrated network/offline behavior is not verified in this ZIP-only execution.

## 10. Security and PII Rules (Data Masking & Guards)
Preserve existing authorization, secret handling and tenant data protections. No browser persistence or telemetry changes are part of this RBG.

## 11. Accessibility Requirements (A11y)
The moved components retain their semantic table, labels, focus styles and accessible actions. Runtime axe and keyboard checks remain host-runtime deferred.

## 12. Background Tasks & Realtime Events
No task scheduling implementation is moved in this presentation-only RBG; existing schedule management stays behind the original hook/API contract.

## 13. Feature Flags & Tenant Settings
No feature flag behavior is changed.

## 14. Cache Invalidation & Consistency
Mutation cache behavior remains in the original hooks and is unchanged.

## 15. Migration, Rollback & Edge Cases (AI Warnings)
Component imports now resolve under `system_ops_backups/components/`. The canonical leaf and existing query/legacy routes remain. Rollback restores the moved presentation paths and their import references from the RBG5 manifest.

## 16. Test Coverage Map & Quality Gates

**Test specs in leaf:** 20  
**Total files under `tests/` (specs plus harness/bootstrap/support):** 23

All `20/20` Vitest spec files (`56/56` tests) pass locally, including newly added `tests/SuperadminSystemOpsBackupsSafety.test.tsx` (5xx/SQL/ORM/credential masking, session-scoped query keys, Hindi Devanagari rendering with zero Arabic characters, combobox `aria-label`, and sanitized `ErrorBoundary` / `error.tsx` logger payloads). Browser/Playwright runtime checks waived by user.

## 17. Architecture Exceptions (ADRs)
Physical inventory confirms API clients, hooks, schemas/types, mocks, constants, tests and URL config are inside this leaf. Host semantic compilation/runtime remains `DEFERRED_TO_HOST_RUNTIME`.


### v18 explicit infrastructure exceptions

- Dynamic virtual list position/height styles, when present, are generated from TanStack Virtual measured geometry. Semantic token classes still control colors, spacing and focus. Static inline business styling is not permitted.
- Static loading placeholders may use fixed positional keys because they are not reorderable server entities. Stable backend identifiers remain required for data rows.
- Form-library `register` attribute spreads target primitive HTML inputs; no blind business-component prop forwarding is allowed.
- Next.js active navigation shells may use a client boundary for `usePathname`; ownership and mutable business state remain inside the feature leaf.

## 18. Known Contract Gaps & Bug Log
- **Backend / OpenAPI contract alignment (Unit 29 refresh, 2026-12-28):** Paired backend owner `backend/src/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups` verified at code level across all `7` routes under `/api/v1/superadmin/system-ops/backups` (incl. `listBackups` `{ data: items, meta }` fix for `ResponseInterceptor` parity & PII-free `?format=rag`). Live DB/Redis/S3/pg_dump/browser checks remain `DEFERRED_TO_HOST_RUNTIME`.
- `contracts/host-stubs.d.ts` declares `7/7` core infrastructure contracts (`@/lib/api`, `@/lib/usePermissions`, `@/lib/logger`, `@/lib/display_value`, `@/components/ui/Feedback/ConfirmProvider`, `@/hooks/useDebouncedValue`, `@/hooks/useUrlState`). Standard host infrastructure/UI primitives consumed outside this 7-contract budget: `@/lib/toast` (migrated from `'sonner'` in Unit 29), `@/components/ui/Pagination`, `@/components/ui/SearchableDropdown`, `@/components/ui/CopyButton`.
- Business source count is `40` (`> 25` heuristic); retained as one cohesive backup snapshot + restore + schedule workflow without destructive splitting.
- Backup type filtering intentionally stays disabled with an explicit contract note (`ui.type_filter_unavailable_contract`) because the API contract does not define an authoritative backup type field.

## 19. Rule Compliance Checklist (35+ Verification Items)
- [x] Canonical `system_ops_backups/` leaf exists with route boundary and documentation trio.
- [x] Backup presentation components are grouped under the leaf's `components/` folder.
- [x] Existing query route, physical legacy route and API contracts are retained.
- [x] API/hook/schema/type/mock/constants/test/URL ownership local to this leaf; cross-leaf import scan passes.
- [ ] Host Vitest and route execution: `DEFERRED_TO_HOST_RUNTIME`.

## 20. Standalone Run, Mock & Test Harness
Tests are co-located under this leaf’s `tests/` folder and import the local components/API contracts. A complete standalone runner is not supplied in this ZIP; host Vitest execution is deferred.


### v18 isolated validation

The root `isolated-validation` adapter supplies documented host primitives for source tests only. It is not a production session/authentication implementation. Each leaf was also checked independently against its own `contracts/host-stubs.d.ts`; per-leaf results are in `validation-evidence/standalone-typechecks.json`.


Browser scenario entry: `tests/harness/SuperadminSystemOpsBackupsDevelopmentHarness.tsx`. The host serves mockServiceWorker.js; scenario overrides execute only original module handlers through MSW getResponse. Gyms Detail requires a fixture gymId prop.

## 21. Module Portability & Host Integration Guide
This is a fully grouped source leaf. Its import graph is statically resolved and it has no sibling business imports; semantic standalone compilation still needs the host toolchain.


### v18 external dependency manifest


| Approved host file |
|---|
| @/lib/api |
| @/components/ui/Pagination |
| @/components/ui/SearchableDropdown |
| @/hooks/useDebouncedValue |
| @/hooks/useUrlState |
| @/components/ui/Feedback/ConfirmProvider |

Deleting this leaf requires removing its route registration/navigation entry only; no sibling business source imports it. Framework libraries are pinned by the isolated validation lockfile.

## 22. Deliverables & Version History (8/8 Portability Score)
RBG 5 relocated six existing backup presentation components, added the canonical leaf route/config and docs trio/host stubs, and updated route imports/contracts. Business behavior and backend contracts were preserved.


### RBG-04 local boundary isolation (v14)
Feature-local route suspense skeletons, error UI boundaries and Next.js error prop contracts are owned in this leaf rather than imported from `platform_shell_layout`. The root role layout remains responsible for global provider composition. New user-facing messages are stored in this leaf’s EN/HI locale files.

### v18 source repair record

Canonical schema/type/constant casing and imports, error-message privacy, explicit cache reconciliation, early-return rendering and standalone host contracts were repaired where applicable. Root evidence records executed checks and outstanding release verification; no 8/8 runtime score is claimed.


### V19-Audit

- **Gate 1 & Rule 11 (Centralized URL Config & Error Propagation):** Flattened `superadmin_system_ops_backups.url_config.ts` and verified 1:1 ownership of `/superadmin/system-ops/backups*` across list, schedule, trigger, download, restore, and health endpoints; updated `useSuperadminSystemOpsBackupsData.ts` to throw `createSuperadminSystemOpsBackupsFormApiError(res)` and moved `!response.success || !response.data` checks in `useSuperadminSystemOpsBackupsUpdateBackupsScheduleMutation.ts` into `mutationFn` so API failures reject cleanly and populate mutation error state.
- **Gate 3 & ESLint Zero-Warning Hygiene:** Removed unused `error` catch bindings in `SuperadminSystemOpsBackupsRestoreModal.tsx` and `SuperadminSystemOpsBackupsTriggerModal.tsx`, named `QueryWrapper` in `useSuperadminSystemOpsBackupsData.test.tsx`, and extracted named `SuperadminSystemOpsBackupsBoundaryVariant` type in `SuperadminSystemOpsBackupsErrorBoundary.tsx`.
- **Gate 7 & Gate 4/8 (Semantic Tokens, Accessibility, Responsive UI & i18n):** Removed all dark-only hex colors, gradients, raw scales (`blue-*`/`slate-*`/`white/*`), opacity modifiers (`bg-card/50`), and arbitrary brackets (`h-[2px]`, `text-[11px]`, `shadow-[...]`) from `SuperadminSystemOpsBackupsMain.tsx` and `SuperadminSystemOpsBackupsTable.tsx`; standardized `z-30` modals, `min-h-11` (`44px`) targets, uniform `size={18} strokeWidth={2}` Lucide icons, `<h1>` landmark on `not-found.tsx`, `displayValue()` table cells, and localized EN/HI strings (`clear_search_query`, `showing_range`, `a11y_copy_backup_id`).

### V20-Audit (2026-12-20, `features` branch)

- **Scope & Counts:** `77` total files, `72` TS/TSX files, `40` executable business source files (`> 25` cohesive backup/restore/schedule lifecycle — NO SPLIT), `23` test/harness files (`20` Vitest spec files, `56/56` passing), `140/140` EN/HI locale parity (`arabicHi: []`, `tripleDotHi: []`), `7/7` core host stubs (+ `Pagination`, `SearchableDropdown`, `CopyButton` documented).
- **Fixed:**
  - **P0 Hindi Locale Bug:** Replaced **74 Arabic strings** in `locales/superadmin_system_ops_backups_hi.json` with proper Hindi Devanagari; fixed `ui.creating_snapshot_ec1115a` (`...` → `…`); added `{id}` placeholders to `a11y_download_backup` / `a11y_restore_backup`; added `ui.filter_by_status_label` (`140/140` parity).
  - Trimmed `contracts/host-stubs.d.ts` from `9 → 7/7` (removed unused `@/lib/socket`, wildcard `@/components/ui/*`, moved `SearchableDropdown` outside 7-contract core manifest, added `@/lib/usePermissions`, synced `useUrlState` default export).
  - Typed `superadminSystemOpsBackupsApiFetch` with `ApiFetchOptions`.
  - Extended `utils/SuperadminSystemOpsBackupsFormApiErrors.ts` with `SUPERADMIN_BACKUPS_HTTP_STATUS`, `SuperadminBackupsScope`, `buildSuperadminBackupsScopeKey`, and `sanitizeSuperadminBackupsMessage` masking `5xx`/SQL/ORM/stack/credential leaks (including `validationErrors`), wired `scopedAll`/`scopedList`/`scopedSchedule` via `usePermissions().user` in `Actions.ts`, `Data.ts`, `ScheduleQuery.ts`, and `UpdateBackupsScheduleMutation.ts`.
  - Hardened `useSuperadminSystemOpsBackupsUnsavedChangesGuard.ts` with SSR guards, `parseSafeUrl`, and fail-closed `confirm().catch(() => false)`.
  - Fixed `constants.ts` raw semantic `text-*` tokens → `*-text`, `Main.tsx` (`text-page-title font-bold`, `placeholder:text-text-secondary`, `role="status" aria-busy`, `aria-label`, `min-w-11`), `RestoreModal.tsx` & `TriggerModal.tsx` (removed `custom-scrollbar`, sanitized toast fallbacks), `ScheduleModal.tsx` (removed `custom-scrollbar`, `border-danger-border`, double-submit guard, conditional `aria-describedby`, `aria-busy`, `role="status"`), `ErrorBoundary.tsx` & `error.tsx` (sanitized `logger.error`, `aria-labelledby`, `role="alert"`, `min-w-11`), `PageSuspenseSkeleton.tsx` (`min-w-0 max-w-full overflow-x-hidden`), and `not-found.tsx` (`min-w-11`).
  - Removed all `as never` (`Actions.test.tsx`, `FormApiErrors.test.ts`) and magic HTTP codes (`development.scenarios.ts`, `DevelopmentScenarios.test.ts`, `MockHandlers.test.ts`, `UpdateBackupsScheduleMutation.test.tsx`), updated `Constants.test.ts`, `DevelopmentHarness.tsx`, `Harness.tsx` (`locale?: 'en' | 'hi'`), added `@/lib/usePermissions` mocks, and created `SuperadminSystemOpsBackupsSafety.test.tsx`.
- **Verification:** `npm run i18n:merge` exit `0` (`5/5` tests, `0` violations, `0` collisions across `143` sources); static scan clean (`arabicHi: []`, `tripleDotHi: []`, `badHits: []`, `rawSemanticTextHits: []`, `magicHttp: []`, `ceilIssues: []`, `asNever: []`, `asAny: []`, `consoleHits: []`, `crossImports: []`, `bomMoji: []`); `npx eslint` exit `0` (`0/0`); `npx vitest run` exit `0` (`20/20` files, `56/56` tests, `20.72s`); `npm run typecheck` exit `0` (`0` errors, `2m32s`).

### Backend Parity Note (2026-12-23, Unit 27)
- **1:1 Backend Owner:** `backend/src/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups` (`SystemOpsBackupsModule`, mounted in `SuperadminSystemOpsModule` `1/6`, zero `exports:`).
- **Matched Routes (`/api/v1/superadmin/system-ops/backups`):** `GET /` (`{ items, meta }` with `totalPages >= 1`), `GET /health`, `GET /schedule`, `GET /:id/download` (short-lived S3 pre-signed URL gated on `COMPLETED && storage_ready === true`, else honest `404`), `PATCH /schedule` (`@Idempotent()` `200`), `POST /trigger` (`@Idempotent()` `202` honest `PENDING` snapshot), `POST /:id/restore` (`@Idempotent()` `202` honest `PENDING` restore run; `409` on non-`COMPLETED` snapshot).
- **Additive Migration:** `1766479060000-SuperadminBackups-AddRestoreRunsAndArtifactMetadata.ts` (applied `1766478160000` untouched; `MASTER_DB` total = `38` migrations, `43` entities).
- **FE Alignment Fixes:** Sanitized invalid URL `statusFilter` values back to `'ALL'` in `useSuperadminSystemOpsBackupsMainViewModel.ts` (+ regression test), fixed EN typo `"Your changes will be lost?"` → `"Your changes will be lost."`, and normalized HI cron phrasing (`"क्रॉन एक्सप्रेशन"` / `"संख्यात्मक क्रॉन एक्सप्रेशन"`).
- **Wave 2D Deferrals:** Actual `pg_dump`, S3 artifact upload (`storage_ready = true`), cron scheduler, and `pg_restore` execution workers remain deferred (`backups-adapters/` and `backups-jobs/` retained with `.gitkeep`). Live Redis (`6379`) closed locally; `ValidationExceptionFilter` does not yet resolve `messageKey` via `nestjs-i18n`.
