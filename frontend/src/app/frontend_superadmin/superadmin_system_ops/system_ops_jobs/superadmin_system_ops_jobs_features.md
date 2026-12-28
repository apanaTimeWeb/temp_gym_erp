---
role: superadmin
domain: superadmin_system_ops
submodule: system_ops_jobs
status: ACTIVE_SOURCE_GROUPING_VERIFIED
version: 18
feature: "superadmin_system_ops_jobs"
owner_role: "superadmin"
module_version: 18
api_contract_source: "supplied Superadmin web ZIP; host API contract source unavailable"
last_verified_date: "2026-10-28"
last_verified_commit: "host-unavailable"
documentation_status: "v12-source-static-audited; host-runtime-deferred"
portability_score: "NOT_VERIFIED (host integration unavailable; target 8/8 pending)"
---

# Superadmin System Ops Jobs — Feature Map

## 1. Scope and Non-Scope (Module Purpose, System Context & Dependencies)

Background-job list, filters, inspection, selection and confirmed retry/cancel/delete/bulk actions for the queue-job lifecycle. Superadmins use this workspace within the existing server-provided role scope. Components, contracts, API calls, query state, mocks and tests remain owned by this leaf. Backend permission enforcement and host runtime integration are outside this source-only evidence boundary.

## 2. Screen Inventory & Component Responsibility Map
Canonical route entry: `frontend_superadmin/superadmin_system_ops/system_ops_jobs/page.tsx`; feature implementation: `frontend_superadmin/superadmin_system_ops/system_ops_jobs/`. The canonical route renders the leaf-owned view directly.


### v18 physical component inventory


| Owned component | Source responsibility |
|---|---|
| components/SuperadminSystemOpsJobsEmptyState.tsx | Renders/orchestrates SuperadminSystemOpsJobsEmptyState within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminSystemOpsJobsErrorBoundary.tsx | Feature-local recoverable render error boundary for system_ops_jobs. |
| components/SuperadminSystemOpsJobsHeader.tsx | Renders/orchestrates SuperadminSystemOpsJobsHeader within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminSystemOpsJobsJobInspectModal.tsx | Renders/orchestrates SuperadminSystemOpsJobsJobInspectModal within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminSystemOpsJobsMain.tsx | Renders/orchestrates SuperadminSystemOpsJobsMain within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminSystemOpsJobsPageSuspenseSkeleton.tsx | Feature-local route loading skeleton for system_ops_jobs, with no sibling-module dependencies. |
| components/SuperadminSystemOpsJobsStatsBar.tsx | Renders/orchestrates SuperadminSystemOpsJobsStatsBar within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminSystemOpsJobsTable.tsx | Renders/orchestrates SuperadminSystemOpsJobsTable within its owning Superadmin feature module; no direct backend implementation. |

## 3. Navigation Contract & User Flows
Overview links use the canonical leaf route. The old `?view=jobs` entry and prior physical route remain as compatibility facades redirecting to the canonical leaf.

## 4. API Contract & UI Data Requirements
Observed jobs API base is `/api/v1/superadmin/system-ops/jobs`. Existing constants include retry-all, lookup-by-id, retry, cancel, clear-completed, bulk-retry, bulk-delete and queue-health routes. All 9 routes match `SystemOpsJobsModule` 1:1.


### v18 source-derived transport map

Expressions below reference the leaf URL configuration; no endpoint is inferred from a UI label. Runtime backend compatibility remains unverified.


| API source and line | Method | Endpoint expression | Runtime data schema |
|---|---|---|---|
| api/superadmin_system_ops_jobs.api.ts:25 | GET | `${SUPERADMIN_SYSTEM_OPS_JOBS_API.BASE}${query}` | Present |
| api/superadmin_system_ops_jobs.api.ts:29 | POST | SUPERADMIN_SYSTEM_OPS_JOBS_API.RETRY_ALL | Present |
| api/superadmin_system_ops_jobs.api.ts:34 | POST | SUPERADMIN_SYSTEM_OPS_JOBS_API.RETRY_JOB(id) | Present |
| api/superadmin_system_ops_jobs.api.ts:39 | POST | SUPERADMIN_SYSTEM_OPS_JOBS_API.CANCEL_JOB(id) | Present |
| api/superadmin_system_ops_jobs.api.ts:44 | DELETE | SUPERADMIN_SYSTEM_OPS_JOBS_API.JOB_BY_ID(id) | Present |
| api/superadmin_system_ops_jobs.api.ts:49 | POST | SUPERADMIN_SYSTEM_OPS_JOBS_API.CLEAR_COMPLETED | Present |
| api/superadmin_system_ops_jobs.api.ts:54 | POST | SUPERADMIN_SYSTEM_OPS_JOBS_API.BULK_RETRY | Present |
| api/superadmin_system_ops_jobs.api.ts:60 | POST | SUPERADMIN_SYSTEM_OPS_JOBS_API.BULK_DELETE | Present |
| api/superadmin_system_ops_jobs_api_fetch.api.ts:11 | GET | url | See API wrapper validation |
| api/superadmin_system_ops_jobs_queue_health.api.ts:13 | GET | SUPERADMIN_SYSTEM_OPS_JOBS_QUEUE_HEALTH.BACKEND_API.BASE | Present |

Response types: `types/superadmin_system_ops_jobs.types.ts`, `types/superadmin_system_ops_jobs_count.types.ts`, `types/superadmin_system_ops_jobs_empty_state.types.ts`, `types/superadmin_system_ops_jobs_header.types.ts`, `types/superadmin_system_ops_jobs_job_inspect_modal.types.ts`, `types/superadmin_system_ops_jobs_mutation.types.ts`, `types/superadmin_system_ops_jobs_next_error_props.types.ts`, `types/superadmin_system_ops_jobs_page.types.ts`, `types/superadmin_system_ops_jobs_stats_bar.types.ts`, `types/superadmin_system_ops_jobs_table.types.ts`, `types/superadmin_system_ops_jobs_v1.types.ts`.

Validation schemas: `schemas/superadmin_system_ops_jobs.schemas.ts`, `schemas/superadmin_system_ops_jobs_api.schemas.ts`, `schemas/superadmin_system_ops_jobs_api_response.schema.ts`, `schemas/superadmin_system_ops_jobs_count.schemas.ts`, `schemas/superadmin_system_ops_jobs_v1.schemas.ts`, `schemas/superadmin_system_ops_jobs_v1_response.schemas.ts`.


### Typed UI data-consumer evidence (v18)

The component-to-contract property map is recorded in `validation-evidence/ui-data-map.json` at delivery root. This leaf has 52 typed property reads with source and declaration line numbers. This is source linkage evidence; live API/OpenAPI and browser rendering remain separate checks.

## 5. Query Key Registry & Server State
Jobs query keys and cache identity live in `api/superadmin_system_ops_jobs.query_keys.ts` (`SUPERADMIN_JOBS_QUERY_KEYS`). Existing `all` and `list` shapes remain intact for compatibility, while runtime hooks use session-scoped `scopedAll(scope)` and `scopedList(scope, queryParams)` derived from `usePermissions().user` (`tenantId:role:userId`).

## 6. Mutation Inventory & Lifecycle Operations
Existing retry, cancel, delete, clear-completed and bulk actions remain implemented through the existing jobs page hook and API layer. No handler or mutation semantics were changed.

## 7. Permissions and Role Rules
Existing superadmin permission/session gates remain unchanged. This move does not grant or remove any permission.

## 8. State Ownership & Architecture Flow
The leaf-owned jobs hooks and TanStack Query cache are authoritative. No business state is shared with sibling leaves.

## 9. Offline, Loading, Empty, and Error States
Existing pending/error/retry states remain in the relocated view. Integrated offline and runtime behavior is not verified in this ZIP-only execution.

## 10. Security and PII Rules (Data Masking & Guards)
Preserve the existing authorization boundary and do not expose job payloads or secrets beyond the current UI behavior. No localStorage, telemetry or API handling changes are included.

## 11. Accessibility Requirements (A11y)
Existing status filters, table controls, inspect modal and visible focus styles are retained in the moved components. Browser-based keyboard/axe checks remain host-runtime deferred.

## 12. Background Tasks & Realtime Events
The leaf only presents job queue state and existing job actions. It does not implement or reconfigure workers or cron scheduling.

## 13. Feature Flags & Tenant Settings
No feature flag behavior is changed.

## 14. Cache Invalidation & Consistency
The existing jobs hook continues to own query invalidation/reconciliation. No cache behavior is modified here.

## 15. Migration, Rollback & Edge Cases (AI Warnings)
Six presentation components now live under `system_ops_jobs/components/`. The leaf route redirects to the existing `?view=jobs` route. Rollback restores paths/imports using the RBG6 manifest.

## 16. Test Coverage Map & Quality Gates
Co-located Vitest suite under `tests/` (`12` spec files + `3` harness files = `15` files total, `32/32` tests passing). Added `SuperadminSystemOpsJobsSafety.test.tsx` covering 5xx/SQL/ORM error masking, session-scoped query keys, Hindi combobox `aria-label` localization, and sanitized `ErrorBoundary` / `error.tsx` logger payloads. Browser/Playwright runtime checks waived by user.

## 17. Architecture Exceptions (ADRs)
Physical inventory confirms Jobs APIs, hooks, schemas/types, constants, mocks, tests and URL config are local to this leaf. Host semantic compilation/runtime remains `DEFERRED_TO_HOST_RUNTIME`.


### v18 explicit infrastructure exceptions

- Dynamic virtual list position/height styles, when present, are generated from TanStack Virtual measured geometry. Semantic token classes still control colors, spacing and focus. Static inline business styling is not permitted.
- Static loading placeholders may use fixed positional keys because they are not reorderable server entities. Stable backend identifiers remain required for data rows.
- Form-library `register` attribute spreads target primitive HTML inputs; no blind business-component prop forwarding is allowed.
- Next.js active navigation shells may use a client boundary for `usePathname`; ownership and mutable business state remain inside the feature leaf.

## 18. Known Contract Gaps & Bug Log
- Live BullMQ worker execution / Redis relay remains deferred to host runtime (`DEFERRED_TO_HOST_RUNTIME`); backend paired unit (`system-ops-jobs`) is verified in this monorepo.
- `contracts/host-stubs.d.ts` declares `7/7` core infrastructure contracts (`@/lib/api`, `@/lib/usePermissions`, `@/lib/logger`, `@/lib/display_value`, `@/components/ui/Feedback/ConfirmProvider`, `@/hooks/useUrlState`, `@/components/ui/SearchableDropdown`). Standard host UI primitives consumed outside this 7-contract budget: `@/components/ui/CopyButton`, `@/components/ui/Pagination`, `@/components/ui/Tooltip`, `@/lib/toast`.
- Business source count is `38` (`> 25` heuristic); retained as one cohesive background-job queue lifecycle leaf without destructive splitting.
- In `SuperadminSystemOpsJobsTable.tsx` and `SuperadminSystemOpsJobsJobInspectModal.tsx`, `job.error` displays the backend job trace field intentionally for Superadmin operations debugging (Rule 01 preservation); API failure toasts and query errors are masked via `sanitizeSuperadminJobsMessage`.

## 19. Rule Compliance Checklist (35+ Verification Items)
- [x] Canonical `system_ops_jobs/` leaf exists with route/config, docs trio and host stubs.
- [x] Jobs presentation components are grouped under the leaf `components/` folder.
- [x] Existing query view and physical legacy paths are retained.
- [x] API/hook/schema/type/mock/constants/test/URL ownership local to this leaf; cross-leaf import scan passes.
- [ ] Host Vitest and route execution: `DEFERRED_TO_HOST_RUNTIME`.

## 20. Standalone Run, Mock & Test Harness
The UI consumes locally owned hooks and contracts. Tests are co-located under this leaf’s `tests/` folder. Host Vitest execution is deferred.


### v18 isolated validation

The root `isolated-validation` adapter supplies documented host primitives for source tests only. It is not a production session/authentication implementation. Each leaf was also checked independently against its own `contracts/host-stubs.d.ts`; per-leaf results are in `validation-evidence/standalone-typechecks.json`.


Browser scenario entry: `tests/harness/SuperadminSystemOpsJobsDevelopmentHarness.tsx`. The host serves mockServiceWorker.js; scenario overrides execute only original module handlers through MSW getResponse. Gyms Detail requires a fixture gymId prop.

## 21. Module Portability & Host Integration Guide
This is a fully grouped source leaf. Its import graph is statically resolved and it has no sibling business imports; semantic standalone compilation still needs the host toolchain.


### v18 external dependency manifest


| Approved host file |
|---|
| @/lib/api |
| @/components/ui/SearchableDropdown |
| @/components/ui/Pagination |
| @/components/ui/Tooltip |
| @/components/ui/Feedback/ConfirmProvider |
| @/hooks/useUrlState |

Deleting this leaf requires removing its route registration/navigation entry only; no sibling business source imports it. Framework libraries are pinned by the isolated validation lockfile.

## 22. Deliverables & Version History (8/8 Portability Score)
RBG 6 moved six jobs UI components into the canonical leaf and updated route/test imports plus route identity. API, query, mutation and permission behavior were not intentionally changed.


### RBG-04 local boundary isolation (v14)
Feature-local route suspense skeletons, error UI boundaries and Next.js error prop contracts are owned in this leaf rather than imported from `platform_shell_layout`. The root role layout remains responsible for global provider composition. New user-facing messages are stored in this leaf’s EN/HI locale files.

### v18 source repair record

Canonical schema/type/constant casing and imports, error-message privacy, explicit cache reconciliation, early-return rendering and standalone host contracts were repaired where applicable. Root evidence records executed checks and outstanding release verification; no 8/8 runtime score is claimed.


### V19-Audit

- **Gate 1 & Rule 11 (Centralized URL Config & Query Purity):** Flattened `superadmin_system_ops_jobs.url_config.ts` and verified 100% of `SUPERADMIN_SYSTEM_OPS_JOBS_API` paths (`BASE`, `RETRY_ALL`, `JOB_BY_ID`, `RETRY_JOB`, `CANCEL_JOB`, `CLEAR_COMPLETED`, `BULK_RETRY`, `BULK_DELETE`, `QUEUE_HEALTH`) belong 1:1 to `/superadmin/system-ops/jobs*`.
- **Gate 3 & ESLint Zero-Warning Hygiene (Resolved 2 Errors + 6 Warnings):** Eliminated render-phase `Date.now()` calls (`react-hooks/purity`) in `useSuperadminSystemOpsJobsPage.ts` by capturing `referenceNowMs` via `useState` + `useEffect` and wrapping `setCurrentPage` in `useCallback` (`react-hooks/exhaustive-deps`); removed unused `_error` parameters in `useSuperadminSystemOpsJobsMutations.ts` and unused `TABLE_COLUMN_COUNT` in `SuperadminSystemOpsJobsTable.tsx`.
- **Gate 7, Gate 4 & Gate 8 (Semantic Tokens, Accessibility & i18n):** Removed all dark-only hex colors, gradients, `rgba(...)`, raw scales (`blue-*`, `rose-*`, `slate-*`, `white/*`), `h-[2px]`, `text-[11px]`, and `shadow-[...]` across `Header.tsx`, `Main.tsx`, `Table.tsx`, and `JobInspectModal.tsx`; standardized `z-30` inspect modal, `min-h-11` (`44px`) touch targets, `size={18} strokeWidth={2}` Lucide icons, `<h1>` landmark on `not-found.tsx`, `displayValue()` table/modal fields, and localized EN/HI strings (`showing_range`, `a11y_copy_job_id`).

### V20-Audit (2026-12-20, `features` branch)

- **Scope & Counts:** `67` total files, `62` TS/TSX files, `38` executable business source files (`> 25` cohesive job queue lifecycle — NO SPLIT), `15` test/harness files (`12` Vitest spec files, `32/32` passing), `149/149` EN/HI locale parity (`hiAscii: [currency.locale]` only), `7/7` core host stubs (+ `CopyButton`, `Pagination`, `Tooltip` documented).
- **Fixed:**
  - Translated all **18 untranslated Roman-Hinglish/English strings** in `locales/superadmin_system_ops_jobs_hi.json` to proper Hindi Devanagari; added `{id}` placeholders to `a11y_cancel_job`/`a11y_delete_job`/`a11y_inspect_job`/`a11y_retry_job`; added `ui.filter_by_status_label` & `ui.filter_by_queue_label` for both `<SearchableDropdown>` comboboxes (`149/149` parity).
  - Trimmed `contracts/host-stubs.d.ts` from `8 → 7/7` (removed unused `@/lib/socket` & wildcard `@/components/ui/*`, added exact `@/lib/usePermissions`, synced `useUrlState` default export and `SearchableDropdown` optional props).
  - Typed `superadminSystemOpsJobsApiFetch` with `ApiFetchOptions`.
  - Added `utils/SuperadminSystemOpsJobsFeedback.ts` (`SUPERADMIN_JOBS_HTTP_STATUS`, `SuperadminJobsScope`, `buildSuperadminJobsScopeKey`, `sanitizeSuperadminJobsMessage`), wired `scopedAll`/`scopedList` via `usePermissions().user` in `usePage.ts` & `useMutations.ts`, masked `5xx`/SQL/ORM/stack leaks in query & all 7 mutations, added `.catch(() => false)` fail-closed confirms on all 4 destructive confirms, and added `t('state.success')` fallback for empty success messages.
  - Replaced raw semantic `text-*` tokens in `constants.ts` and `DevelopmentHarness.tsx`; fixed `superadmin-page-title` → `text-page-title font-bold`, `border-danger` → `border-danger-border`, removed `custom-scrollbar`, added responsive `min-w-0`/`break-words`/`max-w-full`/`overflow-x-hidden`, `StatsBar` `sm:grid-cols-2`, `role="status"`/`aria-busy` skeleton, `role="alert"` + `aria-labelledby` + `ring-focus-ring` + sanitized `logger.error` in `ErrorBoundary.tsx` & `error.tsx`, and `min-w-11` touch targets across `Main.tsx`, `ErrorBoundary.tsx`, `error.tsx`, `not-found.tsx`.
  - Replaced magic HTTP literals with `SUPERADMIN_JOBS_HTTP_STATUS` in `development.scenarios.ts` and 3 test files; mocked `@/lib/usePermissions` in `useMutations.test.tsx` & `usePage.test.ts`; added `locale?: 'en' | 'hi'` to `Harness.tsx`; added `SuperadminSystemOpsJobsSafety.test.tsx`.
- **Verification:** `npm run i18n:merge` exit `0` (`5/5` tests, `0` violations, `0` collisions across `143` sources); static scan clean (`badHits: []`, `rawSemanticTextHits: []`, `magicHttp: []`, `ceilIssues: []`, `asNever: []`, `asAny: []`, `consoleHits: []`, `crossImports: []`, `bomMoji: []`); `npx eslint` exit `0` (`0/0`, `1m49s`); `npx vitest run` exit `0` (`12/12` files, `32/32` tests, `74.24s`); `npm run typecheck` exit `0` (`0` errors, `2m51s`).

### Backend Parity Note (2026-12-23, Unit 30)

- **1:1 Backend Owner:** `backend/src/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/` (`SystemOpsJobsModule`, zero `exports:`, zero DDL, zero self-referential outbox emission).
- **Wired Frozen Routes (`/api/v1/superadmin/system-ops/jobs`):** `GET /` (`{ data, meta }` matching `SuperadminSystemOpsJobsListDataSchema`), `GET /queue-health`, `POST /retry-all`, `POST /clear-completed`, `POST /bulk-retry`, `POST /bulk-delete`, `POST /:id/retry`, `POST /:id/cancel`, `DELETE /:id` (all 7 mutations guarded by durable PG `Idempotency-Key` + `FOR UPDATE` locks + PII-free `audit_logs`).
- **Truthful Semantics:** `PENDING` → `DELAYED`, `PUBLISHED` → `COMPLETED`, `FAILED` + `CANCELLED_BY_SUPERADMIN` → `CANCELLED`, `FAILED` → `FAILED`; `?status=ACTIVE` returns `[]` honestly (`running: 0`); secret/PII payload keys are redacted recursively (`[REDACTED]`); live `PENDING` events cannot be deleted (`409`); `retry-all` excludes explicitly cancelled jobs.
- **FE Fix Applied:** Replaced stale `"Module Purpose"` EN title/module/description with `"Background Jobs"` / `"Monitor async queues, inspect payloads, and manage tasks."` (`hi.json` already localized). Live BullMQ/Redis relay remains `DEFERRED_TO_HOST_RUNTIME`.

### Unit 32 Full-Stack Parity Audit (2026-12-28)
- **URL Prefix Parity:** Migrated `SUPERADMIN_SYSTEM_OPS_JOBS_API_BASE` and `QUEUE_HEALTH` in `config/superadmin_system_ops_jobs.url_config.ts` to `/api/v1/superadmin/system-ops/jobs*`.
- **Toast Adapter:** Migrated direct `'sonner'` import in `hooks/useSuperadminSystemOpsJobsMutations.ts` and `tests/useSuperadminSystemOpsJobsMutations.test.tsx` to `@/lib/toast` (documented outside the `7/7` `host-stubs.d.ts` budget).
- **Mock Contract Symmetry:** Added `GET /queue-health`, clamped `limit<=100`, added `error:` on `404`/`400`/`500` envelopes, added safe `try/catch request.json()` + empty `ids` `400` validation in `SuperadminSystemOpsJobsMockHandlers.ts` and `superadmin_system_ops_jobs_development.scenarios.ts`, and refactored all 9 Unit 32 routes in `frontend/src/lib/superadminMockHandlers.ts` to exact `/api/v1` regexes (removing `failedCount || 1`, `ids.length || 1`, and `|| currentJobs[0]` fake fallbacks; adding `status`/`queue` filtering and honest `400`/`404` responses).
- **BE Contract Tests:** Added `ResponseInterceptor` JSON (top-level `meta`, no `statusCode`), static-before-`:id` controller registration order, and secret-free `?format=rag` assertions to `superadmin-jobs.contract.spec.ts`.
