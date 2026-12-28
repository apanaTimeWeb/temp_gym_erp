---
feature: superadmin_system_ops_cache_management
owner_role: superadmin
module_version: 18
api_contract_source: supplied-v16-source
documentation_status: current
---

# Cache Management

## 1. Scope and Non-Scope (Module Purpose, System Context & Dependencies)

Independent Redis telemetry, tenant selection and confirmed global/tenant cache flushing; no infrastructure-node request executes in this workspace. Superadmins use this workspace within the existing server-provided role scope. Components, contracts, API calls, query state, mocks and tests remain owned by this leaf. Backend permission enforcement and host runtime integration are outside this source-only evidence boundary.

## 2. Screen Inventory & Component Responsibility Map

page.tsx renders components/SuperadminSystemOpsCacheManagementMain.tsx, RedisTelemetrySection, RedisControls and the tenant-selection modal.


### v18 physical component inventory


| Owned component | Source responsibility |
|---|---|
| components/SuperadminSystemOpsCacheManagementFlushTenantModal.tsx | Renders Superadmin System Ops Cache Management Flush Tenant Modal using its declared props and feature-local hooks. |
| components/SuperadminSystemOpsCacheManagementFlushTenantModalFooter.tsx | Renders Superadmin System Ops Cache Management Flush Tenant Modal Footer using its declared props and feature-local hooks. |
| components/SuperadminSystemOpsCacheManagementFlushTenantModalHeader.tsx | Renders Superadmin System Ops Cache Management Flush Tenant Modal Header using its declared props and feature-local hooks. |
| components/SuperadminSystemOpsCacheManagementFlushTenantModalSelectionControls.tsx | Renders Superadmin System Ops Cache Management Flush Tenant Modal Selection Controls using its declared props and feature-local hooks. |
| components/SuperadminSystemOpsCacheManagementFlushTenantModalTenantList.tsx | Renders Superadmin System Ops Cache Management Flush Tenant Modal Tenant List using its declared props and feature-local hooks. |
| components/SuperadminSystemOpsCacheManagementMain.tsx | Composes the independently refreshable cache telemetry and confirmed flush workflow. |
| components/SuperadminSystemOpsCacheManagementPageSuspenseSkeleton.tsx | Feature-owned loading fallback with stable dimensions and translated accessibility status. |
| components/SuperadminSystemOpsCacheManagementRedisControls.tsx | Renders/orchestrates SuperadminSystemOpsCacheManagementRedisControls within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminSystemOpsCacheManagementRedisTelemetry.tsx | Renders/orchestrates SuperadminSystemOpsCacheManagementRedisTelemetry within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminSystemOpsCacheManagementRedisTelemetrySection.tsx | Renders Superadmin System Ops Cache Management Redis Telemetry Section using its declared props and feature-local hooks. |

## 3. Navigation Contract & User Flows

Independent secondary destination: /frontend_superadmin/superadmin_system_ops/system_ops_cache_management. The existing infrastructure destination links here; the domain tab exposes the same destination.

## 4. API Contract & UI Data Requirements

Owned endpoints under `config/superadmin_system_ops_cache_management.url_config.ts` (`/superadmin/system-ops/infrastructure*`):
- `GET /superadmin/system-ops/infrastructure/redis`
- `GET /superadmin/system-ops/infrastructure/tenants`
- `POST /superadmin/system-ops/infrastructure/redis/flush-global` (`Idempotency-Key`)
- `POST /superadmin/system-ops/infrastructure/redis/flush-tenant` (`{ tenantIds }`, `Idempotency-Key`)
- *(Note: `BASE`, `UPTIME_HISTORY`, and `API_HEALTH` remain declared in `url_config.ts` / `api.ts` for compatibility; `Main.tsx` invokes Redis telemetry & flush endpoints only.)*

Response types: `types/superadmin_system_ops_cache_management.types.ts`, `types/superadmin_system_ops_cache_management_flush_tenant_modal.types.ts`, `types/superadmin_system_ops_cache_management_flush_tenant_modal_footer.types.ts`, `types/superadmin_system_ops_cache_management_flush_tenant_modal_header.types.ts`, `types/superadmin_system_ops_cache_management_flush_tenant_modal_selection_controls.types.ts`, `types/superadmin_system_ops_cache_management_flush_tenant_modal_tenant_list.types.ts`, `types/superadmin_system_ops_cache_management_mutation.types.ts`, `types/superadmin_system_ops_cache_management_redis_controls.types.ts`, `types/superadmin_system_ops_cache_management_redis_telemetry.types.ts`, `types/superadmin_system_ops_cache_management_redis_telemetry_section.types.ts`, `types/superadmin_system_ops_cache_management_uptime.types.ts`.

Validation schemas: `schemas/superadmin_system_ops_cache_management.schemas.ts`, `schemas/superadmin_system_ops_cache_management_api.schemas.ts`, `schemas/superadmin_system_ops_cache_management_uptime.schemas.ts`.

## 5. Query Key Registry & Server State

`api/superadmin_system_ops_cache_management.query_keys.ts` exports `SuperadminCacheManagementScope`, `buildSuperadminCacheManagementScopeKey`, `scopedAll`, `scopedRedis`, and `scopedTenants` wired via `usePermissions().user` across `useData.ts`, `useTenants.ts`, `useActions.ts`, and `useFlushTenantMutation.ts`. Legacy keys retained for compatibility.

## 6. Mutation Inventory & Lifecycle Operations

Global flush and tenant flush use confirmation, mutation pending state, same-intent retry keys and authoritative success messages.

## 7. Permissions and Role Rules

Inherited superadmin UI scope. Server-side authorization must be independently enforced; BACKEND_ENFORCEMENT_REQUIRED_NOT_VERIFIABLE_FROM_FRONTEND. No permission grant is inferred from UI visibility.

## 8. State Ownership & Architecture Flow

TanStack Query owns telemetry and tenant API data. Local React state owns the open modal and selection. Idempotency refs contain intent keys only.

## 9. Offline, Loading, Empty, and Error States

Telemetry section renders loading, failure with retry, and zero metrics from valid empty fixtures. Tenant lookup has error/empty/retry behavior. Pending buttons disable repeat submission.

## 10. Security and PII Rules (Data Masking & Guards)

Tenant selector presents only fixture-safe identifiers/names. No browser persistence, auth tokens, or PII telemetry is introduced. Synthetic fixture data only.

## 11. Accessibility Requirements (A11y)

Existing modal focus trap, Escape, focus restoration, labels and 44px controls are preserved. Rendered keyboard/zoom/contrast checks remain DEFERRED_TO_HOST_RUNTIME.

## 12. Background Tasks & Realtime Events

No new realtime contract. Queries refetch after authoritative cache mutations.

## 13. Feature Flags & Tenant Settings

No new feature flag or tenant setting contract.

## 14. Cache Invalidation & Consistency

Mutation success invalidates this leaf query namespace. Failed mutations preserve the intent key for retry.

## 15. Migration, Rollback & Edge Cases (AI Warnings)

Restore the previous archive for rollback. Existing node monitoring route remains valid. No endpoint, DTO or wire enum is renamed.

## 16. Test Coverage Map & Quality Gates

**B33 current inventory:** **60** total files, **38** executable business source files (`> 25` heuristic — cohesive Redis telemetry + global/tenant flush workflow, **NO SPLIT**), **3** Vitest spec files (**9/9** tests passed, zero stderr), **128/128** EN/HI locale keys.
- `tests/SuperadminSystemOpsCacheManagementApi.test.ts`
- `tests/SuperadminSystemOpsCacheManagementMain.test.tsx`
- `tests/SuperadminSystemOpsCacheManagementSafety.test.tsx` *(added in B33: HI localized `<ProgressBar>` labels, `error.tsx` sanitized logger, `5xx`/SQL/ORM masking, scoped query keys)*

Live browser/Playwright checks were waived by the user; paired backend owner `system-ops-cache-management` verified at code level in Unit 30 (2026-12-28). Live Redis/DB/browser checks remain `DEFERRED_TO_HOST_RUNTIME`.

## 17. Architecture Exceptions (ADRs)

Five-gate decision: independent secondary route; independent cache read/mutation lifecycle; multiple prior workflows above 25 files; local mocks/harness; cache flush endpoint family distinct from infrastructure node monitoring. This is a sibling extraction, not a nested submodule or component-only module.


### v18 explicit infrastructure exceptions

- Dynamic virtual list position/height styles, when present, are generated from TanStack Virtual measured geometry. Semantic token classes still control colors, spacing and focus. Static inline business styling is not permitted.
- Static loading placeholders may use fixed positional keys because they are not reorderable server entities. Stable backend identifiers remain required for data rows.
- Form-library `register` attribute spreads target primitive HTML inputs; no blind business-component prop forwarding is allowed.
- Next.js active navigation shells may use a client boundary for `usePathname`; ownership and mutable business state remain inside the feature leaf.

## 18. Known Contract Gaps & Bug Log

### B33 Fresh Audit & Source Repair Log (`features` branch, `59275dfa`, 2026-12-20)
- **Inventory:** `60` total files, `38` executable business source files (`> 25` heuristic — cohesive single operational workflow: Redis cache telemetry + global/tenant flush modal; **NO SPLIT**), `3` Vitest spec files (`9/9` tests passed, zero stderr), `128/128` EN/HI locale keys (`hiAscii`: approved `currency.locale` + `ms_c4ff4a7 = "ms"`).
- **Host stub contract (`contracts/host-stubs.d.ts`):** trimmed from `8` (`> 7` cap) and synced strictly **1:1 (`7/7`, `extraHost: []`)** (`@/lib/api`, `@/lib/usePermissions`, `@/lib/logger`, `@/components/ui/Feedback/ConfirmProvider`, `@/hooks/useUrlState`, `@/components/ui/Tooltip`, `@/components/ui/ProgressBar`).
- **Fixed in B33:**
  - `api_fetch.api.ts`: typed with explicit `ApiFetchOptions`.
  - `utils/SuperadminSystemOpsCacheManagementFeedback.ts` *(new)*, `query_keys.ts`, `useData.ts`, `useTenants.ts`, `useActions.ts`, `useFlushTenantMutation.ts`: wired `scopedAll`/`scopedRedis`/`scopedTenants` via `usePermissions().user` + `StatusCodes`/`UNSAFE_ERROR_PATTERN` error masking.
  - `useUnsavedChangesGuard.ts`: fixed **wrong translation namespace** (`superadmin_system_ops` → `superadmin_system_ops_cache_management`), SSR guards, `parseSafeUrl`, `.catch(() => false)`.
  - `useMainViewModel.ts`: added `isFlushingGlobal` double-submit guard, `.catch(() => false)` fail-closed `confirm()`, and `response.message || t('state.success')` toast fallbacks.
  - `error.tsx`, `not-found.tsx`, `Main.tsx`, `PageSuspenseSkeleton.tsx`, `FlushTenantModal.tsx`, `SelectionControls.tsx`, `RedisTelemetry.tsx`, `RedisTelemetrySection.tsx`: fixed raw `logger.error` leak → `{ name, digest }`, `superadmin-page-title` → `text-page-title font-bold`, removed `custom-scrollbar`, replaced `placeholder:text-text-muted` → `placeholder:text-text-secondary` and `border-danger` → `border-border`, fixed empty `<ProgressBar label="">` → localized labels, added `.catch(() => false)` on modal confirm, `min-w-11` / `min-w-0 max-w-full overflow-x-hidden`.
  - Locales (`en`/`hi`): added `unsaved_changes_title`, `unsaved_changes_message`, `leave_page`, `stay_on_page` (`128/128` parity).
  - Tests & harness: fixed `text-primary` → `text-text-primary` (`Harness.tsx`), magic HTTP `409`/`401` → `StatusCodes` (`Api.test.ts`), mocked `@/lib/usePermissions` (`Main.test.tsx`), added `SuperadminSystemOpsCacheManagementSafety.test.tsx`.
- **Backend / OpenAPI alignment (Unit 30 refresh, 2026-12-28):** Paired backend owner `backend/src/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management` verified at code level across all `4` routes (`/api/v1/superadmin/system-ops/infrastructure/{redis,tenants,redis/flush-global,redis/flush-tenant}`). `'sonner'` migrated to `@/lib/toast` (kept outside the `7`-contract `host-stubs.d.ts` cap), MSW `error:` & malformed JSON `400` added, and `superadminMockHandlers.ts` cache routes aligned to `/api/v1/...` with `data: null` & `400` validation. Live Redis/DB/browser checks remain `DEFERRED_TO_HOST_RUNTIME`.

Host build, authenticated browser execution and backend enforcement remain outside supplied evidence. Other role-wide audit findings are tracked in the root result; this leaf does not certify them.

## 19. Rule Compliance Checklist (35+ Verification Items)

Source parse/import/type checks and behavioral test results are recorded in root validation evidence. Do not interpret authored tests as executed passes.

## 20. Standalone Run, Mock & Test Harness

Run the supplied isolated-validation Vitest configuration or mount this Main inside the host QueryClient, next-intl, theme and ConfirmProvider. Harness initialization is local under tests/harness/.


### v18 isolated validation

The root `isolated-validation` adapter supplies documented host primitives for source tests only. It is not a production session/authentication implementation. Each leaf was also checked independently against its own `contracts/host-stubs.d.ts`; per-leaf results are in `validation-evidence/standalone-typechecks.json`.

## 21. Module Portability & Host Integration Guide

Copy this folder into src/app/frontend_superadmin/superadmin_system_ops/. Supply documented apiFetch, ConfirmProvider, next-intl, URL-state and theme host contracts. Register local MSW handlers only in development/test.


### v18 external dependency manifest


| Approved host file |
|---|
| @/lib/api |
| @/components/ui/Feedback/ConfirmProvider |
| @/components/ui/Tooltip |
| @/components/ui/ProgressBar |
| @/lib/logger |
| @/hooks/useUrlState |

Deleting this leaf requires removing its route registration/navigation entry only; no sibling business source imports it. Framework libraries are pinned by the isolated validation lockfile.

## 22. Deliverables & Version History (8/8 Portability Score)

Extracted from v16 infrastructure source. Root delivery status governs readiness; no standalone 8/8 or production certification is asserted without execution evidence.

### v18 source repair record

Canonical schema/type/constant casing and imports, error-message privacy, explicit cache reconciliation, early-return rendering and standalone host contracts were repaired where applicable. Root evidence records executed checks and outstanding release verification; no 8/8 runtime score is claimed.


### V19-Audit

- **Gate 1 & Rule 11 (Zero Cross-Submodule HTTP Coupling):** Replaced cross-submodule `TENANTS: '/superadmin/gyms'` in `superadmin_system_ops_cache_management.url_config.ts` with module-owned `'/superadmin/system-ops/infrastructure/tenants'` and flattened route/API spread wrappers so 100% of `SUPERADMIN_SYSTEM_OPS_CACHE_MANAGEMENT_API` stays scoped to `/superadmin/system-ops/infrastructure*`. Removed hardcoded English query error fallback messages in `useSuperadminSystemOpsCacheManagementData.ts` and `useSuperadminSystemOpsCacheManagementTenants.ts`.
- **Gate 3 & ESLint Zero-Warning Hygiene (Resolved 1 Error + 5 Warnings):** Eliminated `baselineSelectedTenantIdsRef` render-phase ref read and memoized `tenants` in `SuperadminSystemOpsCacheManagementFlushTenantModal.tsx`; removed unused `normalizedParams`/`useMemo` in `useSuperadminSystemOpsCacheManagementData.ts`, unused `useSuperadminSystemOpsCacheManagementViewModel` import and catch binding in `useSuperadminSystemOpsCacheManagementMainViewModel.ts`, and unused `RedisTelemetrySchema` import in `superadmin_system_ops_cache_management_api.schemas.ts`.
- **Gate 7, Gate 4 & Gate 8 (Semantic Tokens, Localized Route Boundaries & UI Behavior Tests):** Removed all dark-only hex colors, gradients, raw `blue-*`/`white/*` scales, `rgba(...)`, and `h-[2px]` decorative bars from `Main.tsx` and `RedisControls.tsx`; normalized `z-30` flush modal, `ring-focus-ring`, `text-text-secondary`, `text-primary-text`, `text-danger-text`, `text-success-text`, `text-warning-text`, and uniform `size={18} strokeWidth={2}` icons across all components; localized `not-found.tsx` (`<h1>` landmark) and corrected `error.tsx` translation namespace to `'superadmin_system_ops_cache_management'`; added UI behavioral tests in `tests/SuperadminSystemOpsCacheManagementMain.test.tsx`.

### Backend Parity Note (2026-12-23, Unit 28)
- **1:1 Backend Owner:** `backend/src/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management` (`SystemOpsCacheManagementModule`, mounted in `SuperadminSystemOpsModule` `2/6`, zero `exports:`, zero DDL).
- **Matched Active Routes (`/api/v1/superadmin/system-ops/infrastructure`):** `GET /redis` (live `INFO`+`DBSIZE`, truthful `DISCONNECTED` zeros when offline), `GET /tenants` (active `platform_gyms.{id,gym_name}`, zero PII), `POST /redis/flush-global` (`@Idempotent()`, bounded `SCAN`+`UNLINK` strictly on `cache:*`, honest `503` when Redis offline), `POST /redis/flush-tenant` (`@Idempotent()`, UUID-validated active gyms only, `cache:*:{tenantId}:*`, `404` missing gym, `503` when Redis offline).
- **Boundary Note:** Unused legacy `BASE`, `UPTIME_HISTORY`, and `API_HEALTH` constants stay outside active `Main.tsx` and remain reserved for Unit 29 (`system-ops-infrastructure`).
- **FE Alignment Fixes:** Added honest `DISCONNECTED` status banner in `SuperadminSystemOpsCacheManagementRedisTelemetrySection.tsx` and fixed stale `module`/`page` titles in `en.json` (`"Module Purpose"` → `"Cache Management"`) and `hi.json` (`"इंफ्रास्ट्रक्चर प्रबंधन"` → `"कैश प्रबंधन"`).
- **Deferrals:** Live Redis server (`6379`) is closed locally (`DEFERRED_TO_HOST_RUNTIME`); global `ValidationExceptionFilter` does not yet resolve `messageKey` via `nestjs-i18n`.
