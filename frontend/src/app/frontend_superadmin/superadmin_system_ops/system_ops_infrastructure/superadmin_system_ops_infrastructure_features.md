---
role: superadmin
domain: superadmin_system_ops
submodule: system_ops_infrastructure
status: SOURCE_SPLIT_STATIC_AUDIT_REQUIRED
version: 18
api_contract_source: supplied v12 web ZIP
last_verified_date: '2026-10-30'
---
# Superadmin System Ops Infrastructure — Autonomous Feature Map

## 1. Scope and Non-Scope (Module Purpose, System Context & Dependencies)

Infrastructure node metrics and uptime monitoring. Redis cache reads and confirmed flush operations are now owned by system_ops_cache_management. Superadmins use this workspace within the existing server-provided role scope. Components, contracts, API calls, query state, mocks and tests remain owned by this leaf. Backend permission enforcement and host runtime integration are outside this source-only evidence boundary.

## 2. Screen Inventory & Component Responsibility Map
Canonical page: `system_ops_infrastructure/page.tsx`. The original `?view=infrastructure` URL remains compatible through the existing Overview route redirect.


### v18 physical component inventory


| Owned component | Source responsibility |
|---|---|
| components/SuperadminSystemOpsInfrastructureErrorBoundary.tsx | Renders/orchestrates SuperadminSystemOpsInfrastructureErrorBoundary within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminSystemOpsInfrastructureFlushTenantModal.tsx | Renders Superadmin System Ops Infrastructure Flush Tenant Modal using its declared props and feature-local hooks. |
| components/SuperadminSystemOpsInfrastructureFlushTenantModalFooter.tsx | Renders Superadmin System Ops Infrastructure Flush Tenant Modal Footer using its declared props and feature-local hooks. |
| components/SuperadminSystemOpsInfrastructureFlushTenantModalHeader.tsx | Renders Superadmin System Ops Infrastructure Flush Tenant Modal Header using its declared props and feature-local hooks. |
| components/SuperadminSystemOpsInfrastructureFlushTenantModalSelectionControls.tsx | Renders Superadmin System Ops Infrastructure Flush Tenant Modal Selection Controls using its declared props and feature-local hooks. |
| components/SuperadminSystemOpsInfrastructureFlushTenantModalTenantList.tsx | Renders Superadmin System Ops Infrastructure Flush Tenant Modal Tenant List using its declared props and feature-local hooks. |
| components/SuperadminSystemOpsInfrastructureHeader.tsx | Renders/orchestrates SuperadminSystemOpsInfrastructureHeader within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminSystemOpsInfrastructureMain.tsx | Renders and orchestrates SuperadminSystemOpsInfrastructureMain for the owning Superadmin feature module; presentation stays free of direct API calls. |
| components/SuperadminSystemOpsInfrastructurePageSuspenseSkeleton.tsx | Feature-owned loading fallback with stable dimensions and translated accessibility status. |
| components/SuperadminSystemOpsInfrastructureRedisControls.tsx | Renders/orchestrates SuperadminSystemOpsInfrastructureRedisControls within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminSystemOpsInfrastructureRedisTelemetry.tsx | Renders/orchestrates SuperadminSystemOpsInfrastructureRedisTelemetry within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminSystemOpsInfrastructureRedisTelemetrySection.tsx | Renders Superadmin System Ops Infrastructure Redis Telemetry Section using its declared props and feature-local hooks. |
| components/SuperadminSystemOpsInfrastructureResourceMetrics.tsx | Renders/orchestrates SuperadminSystemOpsInfrastructureResourceMetrics within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminSystemOpsInfrastructureUptimeChart.tsx | Renders/orchestrates SuperadminSystemOpsInfrastructureUptimeChart within its owning Superadmin feature module; no direct backend implementation. |

## 3. Navigation Contract & User Flows
System Ops domain secondary tab Infrastructure. New canonical URL `/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure`.

## 4. API Contract & UI Data Requirements
Preserves exact backend-matched endpoints under `/api/v1/superadmin/system-ops/infrastructure` (`/`, `/uptime-history`, `/api-health` owned by Unit 31 `system-ops-infrastructure`, plus retained `/redis`, `/redis/flush-global`, `/redis/flush-tenant`, `/tenants` owned by Unit 30 `system-ops-cache-management`) using module-local `config/superadmin_system_ops_infrastructure.url_config.ts`.


### v18 source-derived transport map

Expressions below reference the leaf URL configuration; no endpoint is inferred from a UI label. Runtime backend compatibility remains unverified.


| API source and line | Method | Endpoint expression | Runtime data schema |
|---|---|---|---|
| api/superadmin_system_ops_infrastructure.api.ts:24 | GET | `${SUPERADMIN_SYSTEM_OPS_INFRASTRUCTURE_API.BASE}${q}` | Present |
| api/superadmin_system_ops_infrastructure.api.ts:26 | GET | SUPERADMIN_SYSTEM_OPS_INFRASTRUCTURE_API.REDIS_TELEMETRY | Present |
| api/superadmin_system_ops_infrastructure.api.ts:27 | GET | SUPERADMIN_SYSTEM_OPS_INFRASTRUCTURE_API.UPTIME_HISTORY | Present |
| api/superadmin_system_ops_infrastructure.api.ts:28 | POST | SUPERADMIN_SYSTEM_OPS_INFRASTRUCTURE_API.REDIS_FLUSH_GLOBAL | Present |
| api/superadmin_system_ops_infrastructure.api.ts:29 | POST | SUPERADMIN_SYSTEM_OPS_INFRASTRUCTURE_API.REDIS_FLUSH_TENANT | Present |
| api/superadmin_system_ops_infrastructure.api.ts:30 | GET | SUPERADMIN_SYSTEM_OPS_INFRASTRUCTURE_API.TENANTS | Present |
| api/superadmin_system_ops_infrastructure_api_fetch.api.ts:11 | GET | url | See API wrapper validation |
| api/superadmin_system_ops_infrastructure_health.api.ts:13 | GET | SUPERADMIN_SYSTEM_OPS_INFRASTRUCTURE_API_HEALTH.BACKEND_API.BASE | Present |

Response types: `types/superadmin_system_ops_infrastructure.types.ts`, `types/superadmin_system_ops_infrastructure_flush_tenant_modal.types.ts`, `types/superadmin_system_ops_infrastructure_flush_tenant_modal_footer.types.ts`, `types/superadmin_system_ops_infrastructure_flush_tenant_modal_header.types.ts`, `types/superadmin_system_ops_infrastructure_flush_tenant_modal_selection_controls.types.ts`, `types/superadmin_system_ops_infrastructure_flush_tenant_modal_tenant_list.types.ts`, `types/superadmin_system_ops_infrastructure_header.types.ts`, `types/superadmin_system_ops_infrastructure_mutation.types.ts`, `types/superadmin_system_ops_infrastructure_redis_controls.types.ts`, `types/superadmin_system_ops_infrastructure_redis_telemetry.types.ts`, `types/superadmin_system_ops_infrastructure_redis_telemetry_section.types.ts`, `types/superadmin_system_ops_infrastructure_resource_metrics.types.ts`, `types/superadmin_system_ops_infrastructure_uptime.types.ts`, `types/superadmin_system_ops_infrastructure_v1.types.ts`.

Validation schemas: `schemas/superadmin_system_ops_infrastructure.schemas.ts`, `schemas/superadmin_system_ops_infrastructure_api.schemas.ts`, `schemas/superadmin_system_ops_infrastructure_api_response.schema.ts`, `schemas/superadmin_system_ops_infrastructure_uptime.schemas.ts`, `schemas/superadmin_system_ops_infrastructure_v1.schemas.ts`, `schemas/superadmin_system_ops_infrastructure_v1_response.schemas.ts`.


### Typed UI data-consumer evidence (v18)

The component-to-contract property map is recorded in `validation-evidence/ui-data-map.json` at delivery root. This leaf has 17 typed property reads with source and declaration line numbers. This is source linkage evidence; live API/OpenAPI and browser rendering remain separate checks.

## 5. Query Key Registry & Server State
`api/superadmin_system_ops_infrastructure.query_keys.ts` exports `SuperadminInfrastructureScope`, `buildSuperadminInfrastructureScopeKey`, `scopedAll`, `scopedNodes`, `scopedRedis`, `scopedTenants`, and `scopedUptimeHistory` wired via `usePermissions().user` across `useData.ts`, `useTenants.ts`, `useUptime.ts`, `useActions.ts`, and `useFlushTenantMutation.ts`. Legacy unscoped keys remain exported for compatibility.

## 6. Mutation Inventory & Lifecycle Operations
`flushGlobalCache` and `flushTenantCache` retain POST + Idempotency-Key headers; no new server behavior is invented.

## 7. Permissions and Role Rules
Superadmin UI; existing confirmations and disabled states kept. Backend enforcement not verified within isolated ZIP.

## 8. State Ownership & Architecture Flow
TanStack Query for node/Redis/tenant/uptime server data; local hook state for filters/confirmation. No cross-sibling state.

## 9. Offline, Loading, Empty, and Error States
Local loading and failure states preserved; live reconnection behavior is DEFERRED_TO_HOST_RUNTIME.

## 10. Security and PII Rules (Data Masking & Guards)
No tenant data in localStorage; no new authorization assumptions. Redis mutations require confirmation.

## 11. Accessibility Requirements (A11y)
Retain focus-safe dialogs, visible button labels, focus ring tokens, and WCAG AA intent; browser axe remains DEFERRED_TO_HOST_RUNTIME.

## 12. Background Tasks & Realtime Events
No new scheduled tasks; existing telemetry queries remain network-driven.

## 13. Feature Flags & Tenant Settings
No new feature flags or entitlements created.

## 14. Cache Invalidation & Consistency
Preserves module-local infrastructure query keys and existing mutation invalidations.

## 15. Migration, Rollback & Edge Cases (AI Warnings)
Source split is additive: legacy query entry redirects to canonical new sibling. Revert by restoring pre-split v12 ZIP.

## 16. Test Coverage Map & Quality Gates
**B32 current inventory:** **93** total files, **52** executable business source files (`> 25` heuristic — see Section 18 overlap note), **20** Vitest spec files, **129/129** EN/HI locale keys. Includes new `tests/SuperadminSystemOpsInfrastructureSafety.test.tsx` (Header `<SearchableDropdown>` HI `aria-label`, `ErrorBoundary` own-namespace `aria-labelledby` + sanitized `logger.error`, `error.tsx` sanitized logger, `5xx`/SQL/ORM masking). Live browser/Playwright checks were waived by the user; backend paired unit is verified in this monorepo while live Redis (`6379`) and historical TSDB uptime storage remain `DEFERRED_TO_HOST_RUNTIME`.

## 17. Architecture Exceptions (ADRs)
Infrastructure is independent from Overview; intentionally duplicates required generic feature-owned hooks and wrappers locally under Strict WET.


### v18 explicit infrastructure exceptions

- Dynamic virtual list position/height styles, when present, are generated from TanStack Virtual measured geometry. Semantic token classes still control colors, spacing and focus. Static inline business styling is not permitted.
- Static loading placeholders may use fixed positional keys because they are not reorderable server entities. Stable backend identifiers remain required for data rows.
- Form-library `register` attribute spreads target primitive HTML inputs; no blind business-component prop forwarding is allowed.
- Next.js active navigation shells may use a client boundary for `usePathname`; ownership and mutable business state remain inside the feature leaf.

## 18. Known Contract Gaps & Bug Log
### B32 Fresh Audit & Source Repair Log (`features` branch, `59275dfa`, 2026-12-20)
- **Inventory:** `93` total files, `52` executable business source files (`> 25` heuristic — **NO destructive deletion/split**: `Main.tsx` renders node metrics/filter/uptime chart, while retained `RedisControls`/`RedisTelemetry*`/`FlushTenantModal*` files remain preserved alongside sibling `B33` `system_ops_cache_management` per Rule 01 Zero Feature Eviction), `20` Vitest spec files, `129/129` EN/HI locale keys (`hiAscii`: approved `currency.locale` + `ms_c4ff4a7 = "ms"`).
- **Host stub contract (`contracts/host-stubs.d.ts`):** trimmed from `8` (`> 7` cap) and synced strictly **1:1 (`7/7`)** (`@/lib/api`, `@/lib/usePermissions`, `@/lib/logger`, `@/lib/display_value`, `@/components/ui/Feedback/ConfirmProvider`, `@/hooks/useUrlState`, `@/components/ui/SearchableDropdown`). Standard host UI primitives outside the `7`-contract budget (`@/components/ui/Tooltip`, `@/components/ui/ProgressBar`, `@/lib/toast`) documented here.
- **Fixed in B32:**
  - `api_fetch.api.ts`: typed with explicit `ApiFetchOptions`.
  - `utils/SuperadminSystemOpsInfrastructureFeedback.ts` *(new)*, `query_keys.ts`, `useData.ts`, `useTenants.ts`, `useUptime.ts`, `useActions.ts`, `useFlushTenantMutation.ts`: wired `scopedAll`/`scopedNodes`/`scopedRedis`/`scopedTenants`/`scopedUptimeHistory` via `usePermissions().user` + `StatusCodes`/`UNSAFE_ERROR_PATTERN` error masking.
  - `useUnsavedChangesGuard.ts`: fixed **wrong translation namespace** (`superadmin_system_ops` → `superadmin_system_ops_infrastructure`), added SSR guards, `parseSafeUrl`, and `.catch(() => false)`.
  - `useMainViewModel.ts`: added `isFlushingGlobal` double-submit guard, `.catch(() => false)` fail-closed `confirm()`, and `response.message || t('state.success')` toast fallbacks.
  - `error.tsx` & `ErrorBoundary.tsx`: fixed raw `logger.error('Infrastructure route error', error)` leak → `{ name, digest }`, fixed **wrong translation namespace** (`superadmin_system_ops` → `superadmin_system_ops_infrastructure`) + sanitized `componentDidCatch` + `useId()` `aria-labelledby` + `min-w-11`.
  - `Header.tsx`, `Main.tsx`, `PageSuspenseSkeleton.tsx`, `not-found.tsx`, `FlushTenantModal*.tsx`, `RedisTelemetry*.tsx`: fixed `superadmin-page-title` → `text-page-title font-bold`, added `aria-label` on `<SearchableDropdown>`, fixed empty `<ProgressBar label="">` → localized labels, removed `custom-scrollbar`, replaced all raw semantic `text-primary`/`text-warning`/`text-danger`/`text-success`/`text-secondary` → `*-text`/`text-text-secondary`/`text-text-primary`, added `role="status"`/`role="alert"`/`min-w-11`/`max-w-full`.
  - Locales (`en`/`hi`): added `filter_by_status_label`, `unsaved_changes_title`, `unsaved_changes_message`, `leave_page`, `stay_on_page` (`129/129` parity).
  - Mocks & tests: replaced real magic HTTP codes with `StatusCodes` (`MockHandlers.ts`, `development.scenarios.ts`, `ApiHealth.test.ts`, `DevelopmentScenarios.test.ts`, `Data.test.tsx`, `Tenants.test.tsx`, `Uptime.test.tsx`); `ScaleFixtures.test.ts: toBe(500)` confirmed as false positive (500-node count); removed all `as never` across 7 test files; fixed `text-primary` → `text-text-primary` (`DevelopmentHarness.tsx`); added `locale?: 'en' | 'hi'` (`Harness.tsx`); added `SuperadminSystemOpsInfrastructureSafety.test.tsx`.
- **Open gaps:**
  - `BIZ: 52 > 25` due to retained Redis/FlushTenantModal components overlapping with `system_ops_cache_management` (preserved for Rule 01 Zero Feature Eviction).
  - Live Redis (`6379`) and historical TSDB uptime store remain deferred to host runtime (`DEFERRED_TO_HOST_RUNTIME`).

## 19. Rule Compliance Checklist (35+ Verification Items)
Source-level file/import/route inventory must be re-run after packaging; no declaration of live test pass is made.

## 20. Standalone Run, Mock & Test Harness
`tests/harness/bootstrap.ts` provides independent MSW setup. Use host test commands once dependencies are available.


### v18 isolated validation

The root `isolated-validation` adapter supplies documented host primitives for source tests only. It is not a production session/authentication implementation. Each leaf was also checked independently against its own `contracts/host-stubs.d.ts`; per-leaf results are in `validation-evidence/standalone-typechecks.json`.


Browser scenario entry: `tests/harness/SuperadminSystemOpsInfrastructureDevelopmentHarness.tsx`. The host serves mockServiceWorker.js; scenario overrides execute only original module handlers through MSW getResponse. Gyms Detail requires a fixture gymId prop.

## 21. Module Portability & Host Integration Guide
ZIP only this leaf with `contracts/host-stubs.d.ts`, local APIs, mocks, tests and translations; integrate with host `@/lib/api`, theme, and next-intl messages.


### v18 external dependency manifest


| Approved host file |
|---|
| @/lib/api |
| @/components/ui/Feedback/ConfirmProvider |
| @/components/ui/Tooltip |
| @/components/ui/SearchableDropdown |
| @/components/ui/ProgressBar |
| @/lib/logger |
| @/hooks/useUrlState |

Deleting this leaf requires removing its route registration/navigation entry only; no sibling business source imports it. Framework libraries are pinned by the isolated validation lockfile.

## 22. Deliverables & Version History (8/8 Portability Score)
v13 structural split of infrastructure from v12 System Ops Overview; original Overview route retained for compatibility.


### RBG-04 local loading recovery
The Next.js `loading.tsx` and `page.tsx` fallbacks now render a locally owned, localized `PageSuspenseSkeleton` component; the owning feature locale files carry the loading accessible-name string. See local tests for the accessible busy status and host integration for runtime execution.

### v18 source repair record

Canonical schema/type/constant casing and imports, error-message privacy, explicit cache reconciliation, early-return rendering and standalone host contracts were repaired where applicable. Root evidence records executed checks and outstanding release verification; no 8/8 runtime score is claimed.


### V19-Audit

- **Gate 1 & Rule 11 (Zero Cross-Submodule HTTP Coupling & Error Propagation):** Fixed cross-submodule `TENANTS: '/superadmin/gyms'` in `superadmin_system_ops_infrastructure.url_config.ts` to module-owned `'/superadmin/system-ops/infrastructure/tenants'` and flattened route/API spread wrappers so 100% of `SUPERADMIN_SYSTEM_OPS_INFRASTRUCTURE_API` stays scoped to `/superadmin/system-ops/infrastructure*`; removed hardcoded English fallback error messages in `useSuperadminSystemOpsInfrastructureData.ts`.
- **Gate 3 & ESLint Zero-Warning Hygiene (Resolved 2 Errors + 3 Warnings):** Fixed `react-hooks/refs` and `react-hooks/exhaustive-deps` in `SuperadminSystemOpsInfrastructureFlushTenantModal.tsx` by memoizing `tenants` and deriving `isDirty = selectedTenantIds.length > 0`; removed unused catch binding in `useSuperadminSystemOpsInfrastructureMainViewModel.ts`, unused `RedisTelemetrySchema` import in `superadmin_system_ops_infrastructure_api.schemas.ts`, and named `QueryWrapper` in `useSuperadminSystemOpsInfrastructureFlushTenantMutation.test.tsx`.
- **Gate 7, Gate 4 & Gate 8 (Semantic Tokens & Localized Route Boundaries):** Removed all dark-only hex colors, gradients, raw `blue-*`/`amber-*`/`emerald-*` scales, `rgba(...)`, and `h-[2px]` bars from `Header.tsx` and `ResourceMetrics.tsx`; normalized `z-30` flush modal, `ring-focus-ring`, `text-text-secondary`, `text-danger-text`, `displayValue()` metric cells, uniform `size={18} strokeWidth={2}` icons, localized `not-found.tsx` (`<h1>` landmark), and corrected `error.tsx` translation namespace to `'superadmin_system_ops_infrastructure'`.

### Backend Parity Note (2026-12-23, Unit 29)
- **1:1 Backend Owner:** `backend/src/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure` (`SystemOpsInfrastructureModule`, mounted in `SuperadminSystemOpsModule` `3/6`, zero `exports:`, zero DDL, `4/7` core slots).
- **Matched Active Routes (`/api/v1/superadmin/system-ops/infrastructure`):** `GET /` (real Node `os` memory % / CPU load on POSIX, `SELECT 1` DB probe, `RedisClientService.checkHealth()`), `GET /uptime-history` (truthful `[]` until TSDB store is connected), `GET /api-health` (real `prom-client` snapshot + recent `FAILED` `events_outbox` incidents with `last_error` stripped). Redis/tenants endpoints stay owned by Unit 28 (`system-ops-cache-management`).
- **FE Alignment Fixes:** Fixed undefined CSS token `var(--text-text-secondary)` → `var(--text-secondary)` in `SuperadminSystemOpsInfrastructureUptimeChart.tsx`, stopped `Force Sync Metrics` from firing Unit 28's disabled `refetchRedis()` in `SuperadminSystemOpsInfrastructureMain.tsx`, and replaced stale `"Module Purpose"` titles in `en.json`.
- **Deferrals:** No historical TSDB uptime store yet; live Redis (`6379`) closed locally (`redis-cache` reports `DEGRADED`); retained pre-split Redis/FlushTenantModal components preserved per Rule 01 (`FE_EXEC=56`); global `ValidationExceptionFilter` does not yet resolve `messageKey` via `nestjs-i18n`.

### Unit 31 Full-Stack Parity Audit (2026-12-28)
- **URL Prefix Parity:** Migrated all 7 entries in `config/superadmin_system_ops_infrastructure.url_config.ts` to `/api/v1/superadmin/system-ops/infrastructure*`.
- **Toast Adapter:** Migrated direct `'sonner'` import in `hooks/useSuperadminSystemOpsInfrastructureMainViewModel.ts` and `tests/useSuperadminSystemOpsInfrastructureMainViewModel.test.ts` to `@/lib/toast` (documented outside the `7/7` `contracts/host-stubs.d.ts` budget).
- **Mock Contract Symmetry:** Added canonical `error:` field to MSW failure envelopes (`SuperadminSystemOpsInfrastructureMockHandlers.ts`, `superadmin_system_ops_infrastructure_development.scenarios.ts`, `SuperadminSystemOpsInfrastructureApiHealth.test.ts`), added `statusFilter` (`400`) and safe `try/catch` `request.json()` (`400`) validation on `REDIS_FLUSH_TENANT`, and converted `frontend/src/lib/superadminMockHandlers.ts` Unit 31 routes (`/api-health`, `/uptime-history`, `/infrastructure`) to exact `/api/v1` regexes with `GET` method + `statusFilter` validation.
- **BE Contract Tests:** Added `ResponseInterceptor` JSON (no `statusCode`) and secret-free `?format=rag` assertions across all 3 endpoints in `superadmin-infrastructure.contract.spec.ts`.
