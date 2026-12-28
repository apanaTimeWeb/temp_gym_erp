---
feature: "superadmin_system_ops_migrations"
owner_role: "superadmin"
module_version: 18
api_contract_source: "supplied Superadmin web source: migrations API, URL config, Zod schemas/types, MSW fixtures and tests"
documentation_status: "v12-source-static-audited; host-runtime-deferred"
portability_score: "NOT_VERIFIED (target 8/8; see Section 22)"
last_verified_date: "2026-10-28"
last_verified_commit: "host-unavailable"
---

# Superadmin System Ops Migrations — Autonomous Sub-Module Contract

## 1. Scope and Non-Scope (Module Purpose, System Context & Dependencies)

Database-migration history and confirmed migration execution within the migration aggregate. Superadmins use this workspace within the existing server-provided role scope. Components, contracts, API calls, query state, mocks and tests remain owned by this leaf. Backend permission enforcement and host runtime integration are outside this source-only evidence boundary.

## 2. Screen Inventory & Component Responsibility Map

| Screen/view | Evidence | Purpose | Principal UI/actions |
|---|---|---|---|
| Migration list and schema rollout view | `components/SuperadminSystemOpsMigrationsMain.tsx` | Show current migration rows and statuses | Retry list query, enter target version, request a rollout, review confirmation |
| Empty state | `components/SuperadminSystemOpsMigrationsEmptyState.tsx` | Explain that no migration rows are available | Informational state; no deletion of list capability |
| Status badge | `components/SuperadminSystemOpsMigrationsMigrationStatusBadge.tsx` | Map a migration status to semantic styling | Display-only status indicator |
| Deployment mutation workflow | `hooks/useSuperadminSystemOpsMigrationsPage.ts`, `hooks/useSuperadminSystemOpsMigrationsDeploymentMutation.ts`, `hooks/useSuperadminSystemOpsMigrationsMainViewModel.ts` | Coordinate validation, confirmation and request lifecycle | Confirm/cancel; submit; retain input after failure; clear input after reported success |

The canonical route owner now lives under this feature's `frontend_superadmin/` path. Runtime route registration and host redirect integration remain `DEFERRED_TO_HOST_RUNTIME` because the host route tree is not included.


### v18 physical component inventory


| Owned component | Source responsibility |
|---|---|
| components/SuperadminSystemOpsMigrationsEmptyState.tsx | Renders/orchestrates SuperadminSystemOpsMigrationsEmptyState within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminSystemOpsMigrationsErrorBoundary.tsx | Feature-local recoverable render error boundary for system_ops_migrations. |
| components/SuperadminSystemOpsMigrationsMain.tsx | Renders/orchestrates SuperadminSystemOpsMigrationsMain within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminSystemOpsMigrationsMigrationStatusBadge.tsx | Renders/orchestrates SuperadminSystemOpsMigrationsMigrationStatusBadge within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminSystemOpsMigrationsPageSuspenseSkeleton.tsx | Feature-local route loading skeleton for system_ops_migrations, with no sibling-module dependencies. |

## 3. Navigation Contract & User Flows

The URL config declares:

- `SUPERADMIN_SYSTEM_OPS_MIGRATIONS_ROUTES.MAIN`: `/frontend_superadmin/superadmin_system_ops/system_ops_migrations`
- `SUPERADMIN_SYSTEM_OPS_MIGRATIONS_ROUTES.CANONICAL_LEAF`: `/frontend_superadmin/superadmin_system_ops/system_ops_migrations`
- `SUPERADMIN_SYSTEM_OPS_MIGRATIONS_API.BASE`: `/api/v1/superadmin/system-ops/migrations`
- `SUPERADMIN_SYSTEM_OPS_MIGRATIONS_API.TRIGGER`: `/api/v1/superadmin/system-ops/migrations/trigger`

These literal values are preserved from `config/superadmin_system_ops_migrations.url_config.ts`; successful host-level navigation and alias handling remain `DEFERRED_TO_HOST_RUNTIME`.

## 4. API Contract & UI Data Requirements

| Operation | Method | Endpoint expression | Request | Response contract/schema | Evidence |
|---|---|---|---|---|---|
| `migrationsApi.fetchMigrations` | `GET` (explicit) | `${SUPERADMIN_SYSTEM_OPS_MIGRATIONS_API.BASE}${search}`; base `/api/v1/superadmin/system-ops/migrations` | Optional `Record<string, string>` serialized through `URLSearchParams` | `MigrationLog[]` validated with `SuperadminMigrationsListDataSchema` | `api/superadmin_system_ops_migrations.api.ts` |
| `migrationsApi.startMigration` | `POST` | `/api/v1/superadmin/system-ops/migrations/trigger` | JSON `{ targetVersion }` and `Idempotency-Key` header | Data shape validated by `MigrationTriggerResponseSchema`: `{ id: string; version: string; status: string }` inside the host API envelope (`202 Accepted`) | Same API file and `schemas/SuperadminSystemOpsMigrationsApiSchema.ts` |

All API transport and unsaved-changes guard helpers live locally inside `api/superadmin_system_ops_migrations_api_fetch.api.ts` and `hooks/useSuperadminSystemOpsMigrationsUnsavedChangesGuard.ts`, maintaining full leaf isolation with zero cross-leaf business imports. No other endpoint is implied by this contract.


### v18 source-derived transport map

Expressions below reference the leaf URL configuration; no endpoint is inferred from a UI label. Runtime backend compatibility remains unverified.


| API source and line | Method | Endpoint expression | Runtime data schema |
|---|---|---|---|
| api/superadmin_system_ops_migrations.api.ts:21 | GET | `${SUPERADMIN_SYSTEM_OPS_MIGRATIONS_API.BASE}${search}` | Present |
| api/superadmin_system_ops_migrations.api.ts:23 | POST | SUPERADMIN_SYSTEM_OPS_MIGRATIONS_API.TRIGGER | Present |
| api/superadmin_system_ops_migrations_api_fetch.api.ts:11 | GET | url | See API wrapper validation |

Response types: `types/superadmin_system_ops_migrations.types.ts`, `types/superadmin_system_ops_migrations_migration_status_badge.types.ts`, `types/superadmin_system_ops_migrations_next_error_props.types.ts`.

Validation schemas: `schemas/superadmin_system_ops_migrations.schemas.ts`, `schemas/superadmin_system_ops_migrations_api.schemas.ts`.


### Typed UI data-consumer evidence (v18)

The component-to-contract property map is recorded in `validation-evidence/ui-data-map.json` at delivery root. This leaf has 8 typed property reads with source and declaration line numbers. This is source linkage evidence; live API/OpenAPI and browser rendering remain separate checks.

## 5. Query Key Registry & Server State

The canonical key factory is expressed in `api/superadmin_system_ops_migrations.query_keys.ts`:

- `all`: `['superadmin_system_ops_migrations', 'system-ops', 'migrations']`
- `list`: `['superadmin_system_ops_migrations', 'system-ops', 'migrations', 'list']`
- `scopedAll(scope)`: `['superadmin_system_ops_migrations', 'system-ops', 'migrations', '<tenantId>:<role>:<userId>']`
- `scopedList(scope)`: `['superadmin_system_ops_migrations', 'system-ops', 'migrations', '<tenantId>:<role>:<userId>', 'list']`

Runtime hooks (`usePage.ts` and `useDeploymentMutation.ts`) use `scopedList(cacheScope)` derived from `usePermissions().user`. Legacy `all`/`list` keys remain intact for compatibility.

## 6. Mutation Inventory & Lifecycle Operations

| Mutation/action | Trigger and guards | Side effects | Retry/idempotency behavior |
|---|---|---|---|
| Start schema rollout | Non-empty, syntax-valid target version; explicit `useConfirm()` dialog must return confirmed | POST trigger endpoint; localized success/error toast; invalidate migration-list query after success | One `crypto.randomUUID()` key per confirmed target-version intent; the same key is retained when that intent fails and is retried; cleared after success or a relevant cancellation |

No rollback mutation is evidenced in the migration API client. Status values such as `ROLLED_BACK`/`ROLLBACK` describe supported data states and do not prove a rollback action exists in this leaf.

## 7. Permissions and Role Rules

The feature is named and routed as a Superadmin capability. The supplied leaf does not provide a complete backend authorization policy or a verifiable client permission guard for rollout access. **Required host condition:** the authenticated backend must authorize the mutation independently of client visibility. Exact role claims, permission names, tenant scopes, and forbidden-role responses are `NOT_VERIFIED_IN_SCOPE`; do not invent them.

## 8. State Ownership & Architecture Flow

- Server state: TanStack Query v5, read through `useQuery` in `useSuperadminSystemOpsMigrationsPage`.
- Mutation state: `useMutation`; pending UI is surfaced via `deploymentMutation.isPending` as `isDeploying`.
- Local UI state: target-version input and validation message via `useState` in `useSuperadminSystemOpsMigrationsMainViewModel`.
- Intent identity: `useRef` stores the selected target version and idempotency UUID through failed retries.
- Confirmation: host `useConfirm()` dialog service.
- Cache identity/invalidation: module-local query keys; list invalidated by the mutation's `onSuccess` handler.

## 9. Offline, Loading, Empty, and Error States

The leaf exposes loading, error, retry/refetch, and mutation error paths. An explicit offline persistence strategy, queued deployment, reconnect retry policy, and background synchronization contract are not present in the supplied module source; those behaviors are `NOT_VERIFIED` and must not be added by assumption.

## 10. Security and PII Rules (Data Masking & Guards)

- Preserve the `Idempotency-Key` requirement for the state-changing POST and reuse its UUID for retries of the same intent.
- Preserve request validation and typed API-envelope handling; do not create alternate endpoints or payload fields.
- Migration records can contain `errorLog` and `errorDetails`; access policy, redaction requirements and backend role filtering are not specified by the supplied web leaf. Treat those external rules as `NOT_VERIFIED_IN_SCOPE`, and do not broaden UI exposure.
- Do not persist migration business records or authorization/tenant data in browser storage.
- Server authorization must remain authoritative; client-side form validation is not an authorization boundary.

## 11. Accessibility Requirements (A11y)

Observed UI evidence includes a programmatically associated label for the version input, `aria-invalid` and conditional `aria-describedby` for validation feedback, a `role="alert"` validation message, column-scoped table headers, semantic buttons, visible pending status, focus-visible styling, and icon accessibility hiding for decorative icons. Preserve these behaviors. Full keyboard/screen-reader and viewport validation has not run in a host browser and remains `DEFERRED_TO_HOST_RUNTIME`.

## 12. Background Tasks & Realtime Events

The web client starts a rollout request and renders the returned state; it does not own a background worker or poll loop in the supplied code. Actual migration execution, job scheduling, rollout completion, and server-side rollback are backend responsibilities whose contracts are outside this archive.

## 13. Feature Flags & Tenant Settings

No feature-flag key or flag provider for this migration leaf was verified in the supplied source. Do not fabricate a rollout flag. Any future flag requirement must be backed by a product contract or code-level definition and recorded before implementation.

## 14. Cache Invalidation & Consistency

On successful deployment, the mutation invalidates `SUPERADMIN_SYSTEM_OPS_MIGRATIONS_QUERY_KEYS.list`. The source does not establish any other affected query key. Keep invalidation scoped to known keys and verify any additional dependent cache through code evidence before adding it.

## 15. Migration, Rollback & Edge Cases (AI Warnings)

This sub-module is the Superadmin UI for schema rollouts; it is not the migration engine. Client-side target-version syntax is accepted by `isValidMigrationTargetVersion` using `/^v?\d+(?:\.\d+){1,2}$/`. Server compatibility, ordering constraints, transactional behavior, rollback eligibility, rollback endpoint/payload, migration checksum, and deploy-window rules are not supplied. The status schema includes `PENDING`, `IN_PROGRESS`, `COMPLETED`, `FAILED`, `ROLLED_BACK`, `SUCCESS`, and `ROLLBACK`; do not infer extra operations from the enum alone.

## 16. Test Coverage Map & Quality Gates

All `14/14` Vitest spec files (`33/33` tests) pass locally (`17/17` files under `tests/` including harnesses/bootstrap). Added `tests/SuperadminSystemOpsMigrationsSafety.test.tsx` covering 5xx/SQL/ORM error masking, session-scoped query keys, Hindi localization rendering, and sanitized `ErrorBoundary` / `error.tsx` logger payloads. Browser/Playwright runtime checks waived by user.

## 17. Architecture Exceptions (ADRs)

**No cross-leaf business dependencies exist.** All API transport, query keys, route boundaries, and unsaved-changes guard logic are module-owned or imported from approved zero-business `@/lib/*` and `@/components/ui/*` infrastructure.


### v18 explicit infrastructure exceptions

- Dynamic virtual list position/height styles, when present, are generated from TanStack Virtual measured geometry. Semantic token classes still control colors, spacing and focus. Static inline business styling is not permitted.
- Static loading placeholders may use fixed positional keys because they are not reorderable server entities. Stable backend identifiers remain required for data rows.
- Form-library `register` attribute spreads target primitive HTML inputs; no blind business-component prop forwarding is allowed.
- Next.js active navigation shells may use a client boundary for `usePathname`; ownership and mutable business state remain inside the feature leaf.

## 18. Known Contract Gaps & Bug Log

- `DEFERRED_TO_HOST_RUNTIME`: live multi-tenant DDL execution worker (`migrations-jobs/.gitkeep` Wave 2D), live PG/Redis/browser/pytest/Selenium; backend paired unit (`system-ops-migrations`) is verified in this monorepo.
- `RESOLVED`: list request now sends explicit `method: 'GET'` in `api/superadmin_system_ops_migrations.api.ts`.
- `RESOLVED`: `contracts/host-stubs.d.ts` declares exact **`7/7`, `extraHost: []`** contracts matching real host signatures 1:1 (`@/lib/api`, `@/lib/usePermissions`, `@/lib/logger`, `@/lib/display_value`, `@/components/ui/CopyButton`, `@/components/ui/Feedback/ConfirmProvider`, `@/lib/toast`).
- `NOT_VERIFIED`: server-side version compatibility, execution status transition, rollback semantics and any tenant-specific rollout scoping.
- `NOT_VERIFIED`: host handling of network timeouts, request cancellation and reconciliation after an ambiguous response.
- `RESOLVED`: All transport and guard helpers are module-owned with zero cross-leaf imports.

No missing external contract may be replaced with invented endpoint details or payload fields.

## 19. Rule Compliance Checklist (35+ Verification Items)

- [x] Canonical terminal leaf folder exists at `superadmin_system_ops/system_ops_migrations/`; no child feature submodule under this leaf.
- [x] Local URL config exists and exports route/API values as `as const`.
- [x] API list and trigger response data schemas are declared in Zod.
- [x] Query key identity is module-prefixed.
- [x] Start-migration mutation sends `Idempotency-Key`.
- [x] Query v5 pending state is consumed as `isPending` / `isDeploying`.
- [x] Local mutable MSW handlers and reset function exist.
- [x] Local `contracts/host-stubs.d.ts` declares the five required web host modules and contains no raw `any` type declarations.
- [x] Local `tests/harness/bootstrap.ts` and `[Role][Submodule]Harness.tsx` are present.
- [x] Zero cross-leaf runtime/business imports — module-owned API transport and unsaved-changes guard verified with zero sibling imports.
- [ ] Standalone TypeScript/test execution — `DEFERRED_TO_HOST_RUNTIME`; no app package manifest/dependency installation is included with the isolated role archive.
- [ ] Live authorization/accessibility/browser E2E — `DEFERRED_TO_HOST_RUNTIME`.

## 20. Standalone Run, Mock & Test Harness

- **Module root:** `frontend_superadmin/superadmin_system_ops/system_ops_migrations/`.
- **Test runner command:** `npm run test -- superadmin_system_ops/system_ops_migrations` (requires the host's configured Vitest script/dependencies; command execution is not asserted as passed here).
- **Mock bootstrap:** import the lifecycle exports from `tests/harness/bootstrap.ts`; call `startSuperadminMockServer()` before tests, `resetSuperadminMockState()` between tests, and `stopSuperadminMockServer()` after the suite.
- **Query cache:** use `createIsolatedQueryClient()` per isolated test to disable retries and eliminate cache carry-over.
- **Provider mounting:** wrap rendered feature content with `tests/harness/SuperadminSystemOpsMigrationsHarness.tsx`.
- **Source-defined mock scenarios:** the mock handler returns a migration list, adds an `IN_PROGRESS` record after a valid idempotent trigger, returns validation failure for missing target/key, returns conflict if a key is reused for a different target version, and returns the prior result for a replay of the same key/target pair. Empty/error/network-timeout coverage must be exercised by the test harness or verified handlers before claiming full scenario parity.
- **Live backend credentials/endpoints:** not provided; no real deployment should be triggered during local UI testing.


### v18 isolated validation

The root `isolated-validation` adapter supplies documented host primitives for source tests only. It is not a production session/authentication implementation. Each leaf was also checked independently against its own `contracts/host-stubs.d.ts`; per-leaf results are in `validation-evidence/standalone-typechecks.json`.


Browser scenario entry: `tests/harness/SuperadminSystemOpsMigrationsDevelopmentHarness.tsx`. The host serves mockServiceWorker.js; scenario overrides execute only original module handlers through MSW getResponse. Gyms Detail requires a fixture gymId prop.

## 21. Module Portability & Host Integration Guide

1. Copy this terminal leaf as a single unit, including its documentation trio, `config/`, `contracts/`, tests, mock data/handlers, locales, schemas/types and all canonical category folders.
2. Ensure the host provides the approved web baseline: React/Next.js, TanStack Query v5, `next-intl`, Zod, MSW/Vitest for tests, `@/lib/toast`, icon/UI primitives, and the documented `@/lib/api`, logger, socket and display-value contracts as actually imported.
3. All API transport and unsaved-changes guard helpers are module-owned inside this leaf with zero cross-leaf imports (`crossImports: []`).
4. Connect only the endpoints and response schemas listed in Section 4. Verify server authorization, migration safety, and error semantics with the backend owner before live rollout.
5. Run isolated typecheck/unit tests, then host browser E2E and accessibility checks. Until these execute, label them `DEFERRED_TO_HOST_RUNTIME`.


### v18 external dependency manifest


| Approved host file |
|---|
| @/lib/api |
| @/components/ui/Feedback/ConfirmProvider |

Deleting this leaf requires removing its route registration/navigation entry only; no sibling business source imports it. Framework libraries are pinned by the isolated validation lockfile.

## 22. Deliverables & Version History (8/8 Portability Score)

### Feature self-audit and portability score

The mandatory eight portability categories are recorded below. A complete score is **not** claimed because isolation defects and host-runtime verification remain open.

- [x] 1. ZIP self-sufficiency artifacts: leaf-local docs, URL config, host stubs, mocks, tests and standalone harness files exist.
- [x] 2. Zero cross-leaf business imports verified across `api/`, `hooks/`, `components/`, and route boundaries.
- [ ] 3. All five canonical mock scenarios (`ACTIVE`, `EMPTY`, `SERVER_500`, `TIMEOUT`, `UNAUTHORIZED`) verified: incomplete/not fully verified from the supplied handlers.
- [x] 4. Bootstrap and provider harness are present.
- [ ] 5. Full token integrity sweep: not verified in this documentation-only checkpoint.
- [x] 6. Loading/error/empty and validation states are present in source; live interaction is not verified here.
- [x] 7. Start-migration mutation carries an idempotency key and retains it for same-intent retries.
- [ ] 8. Responsive breakpoints and no-overflow behavior verified in a browser: `DEFERRED_TO_HOST_RUNTIME`.

### Module changelog

| Version | Date | Author / Agent | Changes and rationale |
|---|---|---|---|
| v1.0.1 | 2026-10-27 | Frontend Agent V2.11 | Reconstructed the feature contract to include all 22 canonical sections, preserving known route/API/schema/test evidence and explicitly separating unverified host contracts and open cross-leaf dependencies. |


### RBG-04 local boundary isolation (v14)
Feature-local route suspense skeletons, error UI boundaries and Next.js error prop contracts are owned in this leaf rather than imported from `platform_shell_layout`. The root role layout remains responsible for global provider composition. New user-facing messages are stored in this leaf’s EN/HI locale files.

### V19-Audit
- Replaced raw hex/dark gradients, raw palette scales, arbitrary `text-[11px]`/`h-[2px]`/`shadow-[...]` classes, and non-compliant border/ring tokens in `SuperadminSystemOpsMigrationsMain.tsx`, `SuperadminSystemOpsMigrationsEmptyState.tsx`, `SuperadminSystemOpsMigrationsMigrationStatusBadge.tsx`, `SuperadminSystemOpsMigrationsErrorBoundary.tsx`, `error.tsx`, `not-found.tsx`, and `superadmin_system_ops_migrations.constants.ts` with semantic CSS variable tokens (`bg-card`, `bg-floating`, `border-border-input`, `focus:border-border-focus`, `ring-focus-ring`, `text-danger-text`, `text-success-text`, `text-warning-text`, `text-primary-text`, `text-text-secondary`).
- Localized hardcoded error fallback in `useSuperadminSystemOpsMigrationsPage.ts` and hardcoded `"Copy version ..."` ARIA label via `ui.a11y_copy_version` in EN/HI locale bundles, completing remaining Hindi translations in `superadmin_system_ops_migrations_hi.json`.
- Used `displayValue()` for nullable/string table cells and normalized `min-h-11` interactive targets, `<h1>` landmarks on `error.tsx`/`not-found.tsx`, and `size={18} strokeWidth={2}` icons.
- Added `TestQueryWrapper` display name in `tests/useSuperadminSystemOpsMigrationsPage.test.tsx`, eliminating the ESLint `react/display-name` error.
- Verified Rule 11 1:1 API prefix ownership (`/api/v1/superadmin/system-ops/migrations`) and zero cross-leaf business imports.

### V20-Audit (2026-12-20, `features` branch)

- **Scope & Counts:** `51` total files, `46` TS/TSX files, `21` executable business source files (cohesive schema rollout history + confirmed trigger), `17` test/harness files (`14` Vitest spec files, `33/33` passing), `75/75` EN/HI locale parity (`arabicHi: []`, `tripleDotHi: []`, `hiAscii: [currency.locale, ui.mobile_heading]`), **`6/7` core host stubs (`extraHost: []`)**.
- **Fixed:**
  - Translated all **24 untranslated English/Roman-Hinglish strings** in `locales/superadmin_system_ops_migrations_hi.json` (replacing placeholder `"Module Purpose"` in both EN & HI with real titles/descriptions); fixed `ui.mobile_heading` placeholder parity (`"{heading}"`).
  - Trimmed/synced `contracts/host-stubs.d.ts` to **`6/7`, `extraHost: []`** (removed unused `@/lib/socket` & wildcard `@/components/ui/*`, added exact `@/lib/usePermissions` and `@/components/ui/CopyButton` matching real `src/components/ui/CopyButton.tsx`).
  - Added explicit `method: 'GET'` in `migrationsApi.fetchMigrations` and `ApiFetchOptions` in `api_fetch.api.ts`.
  - Added `utils/SuperadminSystemOpsMigrationsFeedback.ts` (`SUPERADMIN_MIGRATIONS_HTTP_STATUS`, `SuperadminMigrationsScope`, `buildSuperadminMigrationsScopeKey`, `sanitizeSuperadminMigrationsMessage`), wired `scopedList` via `usePermissions().user` in `usePage.ts` & `useDeploymentMutation.ts`, masked `5xx`/SQL/ORM/stack/credential leaks, stabilized error toast ID (`'superadmin-migrations-deploy-error'`), added double-submit guard + `.catch(() => false)` fail-closed confirm on `requestDeployment`, and hardened `useUnsavedChangesGuard.ts` with SSR guards, `parseSafeUrl`, and `.catch(() => false)`.
  - Fixed `Main.tsx` (`text-page-title font-bold`, `role="status" aria-busy`, `role="alert"`, `min-w-11`, `min-w-0 max-w-full overflow-x-hidden`, disabled input while deploying, `aria-busy` submit button), `ErrorBoundary.tsx` & `error.tsx` (sanitized `logger.error`, `aria-labelledby`, `role="alert"`, `min-w-11`), `PageSuspenseSkeleton.tsx` (`min-w-0 max-w-full overflow-x-hidden`), and `not-found.tsx` (`min-w-11`).
  - Replaced all `as never` (`Api.test.ts`, `DeploymentMutation.test.tsx`, `Page.test.tsx`) and magic HTTP codes (`MockHandlers.ts`, `development.scenarios.ts`, `DevelopmentScenarios.test.ts`, `MockHandlers.test.ts`), fixed `DevelopmentHarness.tsx` (`text-text-primary`), added `locale?: 'en' | 'hi'` (`Harness.tsx`), mocked `@/lib/usePermissions`, added fail-closed confirm test (`Page.test.tsx`), and created `SuperadminSystemOpsMigrationsSafety.test.tsx`.
- **Verification:** `npm run i18n:merge` exit `0` (`5/5` tests, `0` violations, `0` collisions across `143` sources); static scan clean (`badHits: []`, `rawSemanticTextHits: []`, `magicHttp: []`, `ceilIssues: []`, `asNever: []`, `asAny: []`, `consoleHits: []`, `crossImports: []`, `bomMoji: []`); `npx eslint` exit `0` (`0/0`); `npx vitest run` exit `0` (`14/14` files, `33/33` tests, `17.41s`); `npm run typecheck` exit `0` (`0` errors, `2m11s`).

### Backend Parity Note (2026-12-23, Unit 31)

- **1:1 Backend Owner:** `backend/src/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/` (`SystemOpsMigrationsModule`, zero `exports:`, zero new DDL, reuses `1766478220000`).
- **Wired Frozen Routes (`/api/v1/superadmin/system-ops/migrations`):** `GET /` (`{ data, meta }` matching `SuperadminMigrationsListDataSchema`, escaped error-free `?format=rag`), `POST /trigger` (`202 Accepted`, `@Idempotent()`, `{ id, version, status: 'PENDING' }`, durable PG `Idempotency-Key`, `SUPERADMIN.MIGRATION.TRIGGERED` outbox event, PII-free `audit_logs`).
- **Honest Semantics:** Queued rollouts persist `PENDING` honestly (live multi-tenant DDL worker deferred to Wave 2D); returns `409 MIGRATIONS.ROLLOUT.NO_ACTIVE_TENANTS` when 0 active gyms exist and `409 MIGRATIONS.ROLLOUT.ALREADY_QUEUED` when already queued/running; `?status=ROLLED_BACK`/`ROLLBACK` return `[]` honestly; `errorLog` sanitized to single line `<= 200` chars.
- **FE Fix Applied:** Added `shrink-0` to `AlertTriangle` icon inside table error summary for narrow 320px viewports (`locales/{en,hi}.json` already clean at `75/75`).

### Unit 33 Full-Stack Parity Audit (2026-12-28)
- **URL Prefix Parity:** Migrated `BASE` & `TRIGGER` in `config/superadmin_system_ops_migrations.url_config.ts` to `/api/v1/superadmin/system-ops/migrations*`.
- **Toast Adapter:** Migrated direct `'sonner'` import in `hooks/useSuperadminSystemOpsMigrationsDeploymentMutation.ts` and tests to `@/lib/toast` (`contracts/host-stubs.d.ts` updated `6/7 → 7/7`, `extraHost: []`).
- **Mock Contract Symmetry:** Added `ACCEPTED: 202`, `status` filtering, safe `try/catch request.json()`, `targetVersion` regex validation, `PENDING` honest trigger status, `202 Accepted` status code, and canonical `error:` on `400`/`409`/`401`/`500` envelopes in `SuperadminSystemOpsMigrationsMockHandlers.ts` & `development.scenarios.ts`. Refactored `frontend/src/lib/superadminMockHandlers.ts` Unit 33 routes to exact `/api/v1` regexes + HTTP method guards (removing fake `'v2.5.0'` default fallback and returning `202` + `PENDING`).
- **BE Contract Tests:** Added `ResponseInterceptor` JSON (top-level `meta`, no `statusCode`) and error-free `?format=rag` assertions to `superadmin-migrations.contract.spec.ts`.

