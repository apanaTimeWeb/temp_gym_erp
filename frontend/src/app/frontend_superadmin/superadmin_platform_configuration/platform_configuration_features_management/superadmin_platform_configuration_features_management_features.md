---
feature: "superadmin_platform_configuration_features_management"
owner_role: "superadmin"
module_version: 18
api_contract_source: "web-zip-extraction"
source_archive: "frontend-superadmin-v12-FINAL.zip"
last_verified_date: "2026-10-30"
last_verified_commit: "host-unavailable"
documentation_status: "v12-source-static-audited; host-runtime-deferred"
portability_score: "NOT_YET_VERIFIED (target 8/8)"
---

# Superadmin Features Management — Autonomous Sub-Module Contract

This specification was generated from the supplied Superadmin web ZIP and the original domain feature contract `superadmin_platform_configuration_features_features.md`. The inherited master contract remains at the parent domain root; this leaf document records the current autonomous leaf ownership after RBG1 structural migration. Any unknown contract is explicitly marked `NOT_VERIFIED` or `BLOCKED_BY_SUPPLIED_CONTRACT` rather than inferred.

## 1. Scope and Non-Scope (Module Purpose, System Context & Dependencies)

Feature-flag metadata, rollout selection, status changes and flag history; static tier availability is an internal configuration view, and release-note publishing has its own sibling. Superadmins use this workspace within the existing server-provided role scope. Components, contracts, API calls, query state, mocks and tests remain owned by this leaf. Backend permission enforcement and host runtime integration are outside this source-only evidence boundary.

## 2. Screen Inventory & Component Responsibility Map

### Route-entry evidence

| Entry file | Filesystem-derived route | Evidence boundary |
| --- | --- | --- |
| `page.tsx` | `/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management` | Canonical route entry present in owning feature module; host alias redirects are specified separately |
| `loading.tsx` | `/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management (loading.tsx)` | Canonical route entry present in owning feature module; host alias redirects are specified separately |
| `error.tsx` | `/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management (error.tsx)` | Canonical route entry present in owning feature module; host alias redirects are specified separately |
| `not-found.tsx` | `/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management (not-found.tsx)` | Canonical route entry present in owning feature module; host alias redirects are specified separately |

### Leaf-owned artifact inventory

| Category | File count | Notes |
| --- | ---: | --- |
| `components/` | 8 | Example: `components/SuperadminPlatformConfigurationFeaturesManagementTierMatrix.tsx` |
| `hooks/` | 13 | Example: `hooks/useSuperadminPlatformConfigurationFeaturesManagementActions.ts` |
| `api/` | 2 | Example: `api/superadmin_platform_configuration_features_management.api.ts` |
| `state/` | 1 | Example: `state/SuperadminPlatformConfigurationFeaturesManagementGitkeep` |
| `types/` | 10 | Example: `types/superadmin_platform_configuration_features_management.types.ts` |
| `schemas/` | 4 | Example: `schemas/superadmin_platform_configuration_features_management_api.schemas.ts` |
| `utils/` | 3 | Example: `utils/SuperadminPlatformConfigurationFeaturesManagementDateUtils.ts` |
| `mocks/` | 3 | Example: `mocks/fixtures/SuperadminPlatformConfigurationFeaturesManagementMockFixtures.ts` |
| `tests/` | 24 | 21 `*.test.ts`/`*.test.tsx` spec files plus 3 harness/support files |
| `config/` | 4 | Example: `api/superadmin_platform_configuration_features_management.query_keys.ts` |
| `contracts/` | 1 | Example: `contracts/host-stubs.d.ts` |
| `locales/` | 2 | Example: `locales/superadmin_platform_configuration_features_management_en.json` |

**Total leaf files:** 82.
**Direct leaf-root files:** `error.tsx`, `loading.tsx`, `not-found.tsx`, `page.tsx`, `superadmin_platform_configuration_features_management_features.md`, `superadmin_platform_configuration_features_management_forbidden.md`, `superadmin_platform_configuration_features_management_theme_contract.md`.

This inventory is generated from the current v12 working tree. Test-source counts are distinct from harness/bootstrap support files; host test execution remains unverified.

### Direct leaf-root files

- `error.tsx`
- `loading.tsx`
- `not-found.tsx`
- `page.tsx`

This inventory is generated from the current filesystem and is authoritative for file placement only. Component responsibility and supported business behavior must be inferred from the actual source implementation, not from filenames alone.



### v18 physical component inventory


| Owned component | Source responsibility |
|---|---|
| components/SuperadminPlatformConfigurationFeaturesManagementPageSuspenseSkeleton.tsx | Feature-local route loading skeleton for platform_configuration_features_management, with no sibling-module dependencies. |
| components/SuperadminPlatformConfigurationFeaturesManagementTierMatrix.tsx | Renders/orchestrates SuperadminPlatformConfigurationFeaturesTierMatrix within its owning Superadmin feature module; no direct backend implementation. |
| components/features_management_flags_panel/SuperadminPlatformConfigurationFeaturesManagementFlagsPanel.tsx | Renders/orchestrates SuperadminPlatformConfigurationFeaturesFlagsPanel within its owning Superadmin feature module; no direct backend implementation. |
| components/features_management_header/SuperadminPlatformConfigurationFeaturesManagementHeader.tsx | Renders/orchestrates SuperadminPlatformConfigurationFeaturesHeader within its owning Superadmin feature module; no direct backend implementation. |
| components/features_management_main/SuperadminPlatformConfigurationFeaturesManagementMain.tsx | Renders/orchestrates SuperadminPlatformConfigurationFeaturesMain within its owning Superadmin feature module; no direct backend implementation. |
| components/features_management_modals/SuperadminPlatformConfigurationFeaturesManagementFeatureHistoryModal.tsx | Renders/orchestrates SuperadminPlatformConfigurationFeaturesFeatureHistoryModal within its owning Superadmin feature module; no direct backend implementation. |
| components/features_management_modals/SuperadminPlatformConfigurationFeaturesManagementFeatureMetadataModal.tsx | Metadata editing uses the leaf-local RHF/Zod contract and preserves server 400 validation errors inline. |
| components/features_management_modals/SuperadminPlatformConfigurationFeaturesManagementFeatureRolloutModal.tsx | Renders/orchestrates SuperadminPlatformConfigurationFeaturesFeatureRolloutModal within its owning Superadmin feature module; no direct backend implementation. |
| components/features_management_release_notes_panel/SuperadminPlatformConfigurationFeaturesManagementReleaseNotesPanel.tsx | Renders/orchestrates SuperadminPlatformConfigurationFeaturesReleaseNotesPanel within its owning Superadmin feature module; no direct backend implementation. |

## 3. Navigation Contract & User Flows

### Route identity evidence

- Leaf route-entry directory: `/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/` (filesystem-derived from this ZIP).
- Leaf entry file present: `page.tsx` = `present`.
- Configured parent/compatibility route value: `/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management`.
- Where a parent route shim exists, its redirect and query forwarding are governed by the actual `page.tsx` implementation and the route regression tests; this text does not define a new alias.
- API endpoint paths listed in Section 4 are backend request URLs, not browser page routes.
- Any route alias not evidenced by a route-entry file or the centralized URL config is `NOT_VERIFIED_IN_SCOPE`; retain existing behavior and do not invent routes.

### Navigation behavior source of truth

- Start with the route-entry files and the component tree imported by `page.tsx`.
- Use the feature-owned API operation and mutation inventories in Sections 4 and 6 to identify supported actions.
- Direct detail/add routes outside this leaf are not declared by this leaf contract. Existing Gym legacy route placement and System Ops ownership remain tracked contract exceptions.

## 4. API Contract & UI Data Requirements

### API-client callsites observed in source

The table below records `apiFetch` callsites from this leaf’s `api/` directory. A method shown as `OMITTED_AT_CALLSITE` was not explicitly supplied at the callsite; the host transport default is not verified from this role-only ZIP. Endpoint expressions and schema names are preserved from code, not inferred from backend conventions.

| Operation property | Method | Endpoint expression | Generic response data type | Runtime schema option | Idempotency key present | Source file |
| --- | --- | --- | --- | --- | --- | --- |
| `fetchTenants` | `OMITTED_AT_CALLSITE` | `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.TENANTS` | `SuperadminPlatformConfigurationFeaturesTenant[]` | dataSchema | no / not evidenced in this call | `superadmin_platform_configuration_features_management.api.ts` |
| `fetchFeatures` | `OMITTED_AT_CALLSITE` | `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.BASE` | `{
        flags: FeatureFlag[];
        notes: ReleaseNote[];
    }` | dataSchema | no / not evidenced in this call | `superadmin_platform_configuration_features_management.api.ts` |
| `fetchFeatureFlagHistory` | `OMITTED_AT_CALLSITE` | `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.FLAG_HISTORY(id)` | `SuperadminFeatureHistoryEntry[]` | dataSchema | no / not evidenced in this call | `superadmin_platform_configuration_features_management.api.ts` |
| `createFeatureFlag` | `"POST"` | `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.FLAGS` | `FeatureFlag` | dataSchema | yes | `superadmin_platform_configuration_features_management.api.ts` |
| `updateFeatureFlag` | `"PATCH"` | `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.FLAG(id)` | `FeatureFlag` | dataSchema | yes | `superadmin_platform_configuration_features_management.api.ts` |
| `toggleFeatureFlag` | `"POST"` | `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.FLAG_TOGGLE(id)` | `FeatureFlag` | dataSchema | yes | `superadmin_platform_configuration_features_management.api.ts` |
| `deleteFeatureFlag` | `"DELETE"` | `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.FLAG(id)` | `void` | dataSchema | yes | `superadmin_platform_configuration_features_management.api.ts` |
| `createReleaseNote` | `"POST"` | `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.NOTES` | `ReleaseNote` | dataSchema | yes | `superadmin_platform_configuration_features_management.api.ts` |
| `updateReleaseNote` | `"PATCH"` | `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.NOTE(id)` | `ReleaseNote` | dataSchema | yes | `superadmin_platform_configuration_features_management.api.ts` |
| `deleteReleaseNote` | `"DELETE"` | `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.NOTE(id)` | `void` | dataSchema | yes | `superadmin_platform_configuration_features_management.api.ts` |

### Canonical URL configuration values observed in source

| Config symbol / property | Declared value |
| --- | --- |
| `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API[BASE]` | `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_API_BASE` |
| `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API[TENANTS]` | `"/superadmin/gyms"` |
| `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API[FLAGS]` | `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_FLAGS_BASE` |
| `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API[FLAG]` | `(id: string) => `${SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_FLAGS_BASE}/${encodeURIComponent(id)}`` |
| `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API[FLAG_HISTORY]` | `(id: string) => `${SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_FLAGS_BASE}/${encodeURIComponent(id)}/history`` |
| `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API[FLAG_TOGGLE]` | `(id: string) => `${SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_FLAGS_BASE}/${encodeURIComponent(id)}/toggle`` |
| `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API[NOTES]` | `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_NOTES_BASE` |
| `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API[NOTE]` | `(id: string) => `${SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_NOTES_BASE}/${encodeURIComponent(id)}`` |

### Route config and contract boundaries

- URL config file(s): `superadmin_platform_configuration_features_management.url_config.ts`.
- Configured `*_ROUTES.MAIN` value: `"/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management"`.
- Response field shapes and mutation payloads are governed by the TypeScript/Zod schemas and function signatures in this leaf; values not declared there must not be invented.
- Public URL aliases/rewrites outside the supplied role tree and live backend behavior are `NOT_VERIFIED_IN_SCOPE`.


### v18 source-derived transport map

Expressions below reference the leaf URL configuration; no endpoint is inferred from a UI label. Runtime backend compatibility remains unverified.


| API source and line | Method | Endpoint expression | Runtime data schema |
|---|---|---|---|
| api/superadmin_platform_configuration_features_management.api.ts:12 | GET | SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.TENANTS | Present |
| api/superadmin_platform_configuration_features_management.api.ts:13 | GET | SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.BASE | Present |
| api/superadmin_platform_configuration_features_management.api.ts:20 | GET | SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.FLAG_HISTORY(id) | Present |
| api/superadmin_platform_configuration_features_management.api.ts:23 | POST | SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.FLAGS | Present |
| api/superadmin_platform_configuration_features_management.api.ts:29 | PATCH | SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.FLAG(id) | Present |
| api/superadmin_platform_configuration_features_management.api.ts:35 | POST | SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.FLAG_TOGGLE(id) | Present |
| api/superadmin_platform_configuration_features_management.api.ts:40 | DELETE | SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.FLAG(id) | Present |
| api/superadmin_platform_configuration_features_management.api.ts:45 | POST | SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.NOTES | Present |
| api/superadmin_platform_configuration_features_management.api.ts:51 | PATCH | SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.NOTE(id) | Present |
| api/superadmin_platform_configuration_features_management.api.ts:57 | DELETE | SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.NOTE(id) | Present |
| api/superadmin_platform_configuration_features_management_api_fetch.api.ts:11 | GET | url | See API wrapper validation |

Response types: `types/superadmin_platform_configuration_features_management.types.ts`, `types/superadmin_platform_configuration_features_management_actions.types.ts`, `types/superadmin_platform_configuration_features_management_feature_history_modal.types.ts`, `types/superadmin_platform_configuration_features_management_feature_metadata_modal.types.ts`, `types/superadmin_platform_configuration_features_management_flags_panel.types.ts`, `types/superadmin_platform_configuration_features_management_header.types.ts`, `types/superadmin_platform_configuration_features_management_mutation.types.ts`, `types/superadmin_platform_configuration_features_management_next_error_props.types.ts`, `types/superadmin_platform_configuration_features_management_release_notes_panel.types.ts`, `types/superadmin_platform_configuration_features_management_tier_matrix.types.ts`, `types/superadmin_platform_configuration_features_management_ui.types.ts`.

Validation schemas: `schemas/superadmin_platform_configuration_features_management_api.schemas.ts`, `schemas/superadmin_platform_configuration_features_management_feature_metadata.schemas.ts`, `schemas/superadmin_platform_configuration_features_management_types.schemas.ts`, `schemas/superadmin_platform_configuration_features_management_ui.schemas.ts`.


### Typed UI data-consumer evidence (v18)

The component-to-contract property map is recorded in `validation-evidence/ui-data-map.json` at delivery root. This leaf has 69 typed property reads with source and declaration line numbers. This is source linkage evidence; live API/OpenAPI and browser rendering remain separate checks.

## 5. Query Key Registry & Server State

### `api/superadmin_platform_configuration_features_management.query_keys.ts`

```typescript
/**
 * @description Canonical actor/tenant-scoped TanStack Query key registry for Superadmin Features.
 * @invariant Query identity isolates cache across session/tenant switches and preserves resource identity.
 */
export interface SuperadminPlatformConfigurationFeaturesScope {
  tenantId?: string | null;
  userId?: string | null;
  role?: string | null;
}

export function buildSuperadminPlatformConfigurationFeaturesScopeKey(
  scope?: SuperadminPlatformConfigurationFeaturesScope | string | null,
): string {
  if (typeof scope === 'string') return scope.trim() || 'anonymous';
  const tenantId = scope?.tenantId?.trim() || 'global';
  const userId = scope?.userId?.trim() || 'anonymous';
  const role = scope?.role?.trim() || 'unverified';
  return `${tenantId}:${userId}:${role}`;
}

export const SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS = {
  all: ['superadmin_platform_configuration_features', 'features'] as const,
  history: (flagId: string) => ['superadmin_platform_configuration_features', 'features', 'history', flagId] as const,
  tenants: ['superadmin_platform_configuration_features', 'features', 'tenants'] as const,
  rolloutInsights: ['superadmin_platform_configuration_features', 'features_rollout_insights'] as const,
  scopedAll: (scope?: SuperadminPlatformConfigurationFeaturesScope | string | null) =>
    [
      'superadmin_platform_configuration_features',
      buildSuperadminPlatformConfigurationFeaturesScopeKey(scope),
      'features',
    ] as const,
  scopedHistory: (scope: SuperadminPlatformConfigurationFeaturesScope | string | null | undefined, flagId: string) =>
    [
      'superadmin_platform_configuration_features',
      buildSuperadminPlatformConfigurationFeaturesScopeKey(scope),
      'features',
      'history',
      flagId,
    ] as const,
  scopedTenants: (scope?: SuperadminPlatformConfigurationFeaturesScope | string | null) =>
    [
      'superadmin_platform_configuration_features',
      buildSuperadminPlatformConfigurationFeaturesScopeKey(scope),
      'features',
      'tenants',
    ] as const,
  scopedRolloutInsights: (scope?: SuperadminPlatformConfigurationFeaturesScope | string | null) =>
    [
      'superadmin_platform_configuration_features',
      buildSuperadminPlatformConfigurationFeaturesScopeKey(scope),
      'features_rollout_insights',
    ] as const,
} as const;
```

All reads (`useData`, `useFeatureHistory`, `useFeatureRolloutData`) and all 4 mutations (`StatusMutation`, `UpdateMutation`, `ReleaseNoteCreateMutation`, `ReleaseNoteDeleteMutation`) use actor/tenant-scoped keys wired via `usePermissions().user`. Live cache/invalidation behavior remains a host-runtime verification gate.

## 6. Mutation Inventory & Lifecycle Operations

| Function | Method evidence | URL expression | Source file |
| --- | --- | --- | --- |
| fetchTenants | NOT_VERIFIED — inspect this operation call block | Observed expression SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.TENANTS; method still requires exact call-block verification | superadmin_platform_configuration_features/features_management/api/superadmin_platform_configuration_features_management.api.ts |
| fetchFeatures | NOT_VERIFIED — inspect this operation call block | NOT_VERIFIED — follow its exact URL-config reference | superadmin_platform_configuration_features/features_management/api/superadmin_platform_configuration_features_management.api.ts |
| fetchFeatureFlagHistory | NOT_VERIFIED — inspect this operation call block | Observed expression SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.FLAG_HISTORY(id); method still requires exact call-block verification | superadmin_platform_configuration_features/features_management/api/superadmin_platform_configuration_features_management.api.ts |
| createFeatureFlag | NOT_VERIFIED — inspect this operation call block | Observed expression SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.FLAGS; method still requires exact call-block verification | superadmin_platform_configuration_features/features_management/api/superadmin_platform_configuration_features_management.api.ts |
| updateFeatureFlag | NOT_VERIFIED — inspect this operation call block | Observed expression SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.FLAG(id); method still requires exact call-block verification | superadmin_platform_configuration_features/features_management/api/superadmin_platform_configuration_features_management.api.ts |
| toggleFeatureFlag | NOT_VERIFIED — inspect this operation call block | Observed expression SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.FLAG_TOGGLE(id); method still requires exact call-block verification | superadmin_platform_configuration_features/features_management/api/superadmin_platform_configuration_features_management.api.ts |
| deleteFeatureFlag | NOT_VERIFIED — inspect this operation call block | Observed expression SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.FLAG(id); method still requires exact call-block verification | superadmin_platform_configuration_features/features_management/api/superadmin_platform_configuration_features_management.api.ts |
| createReleaseNote | NOT_VERIFIED — inspect this operation call block | Observed expression SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.NOTES; method still requires exact call-block verification | superadmin_platform_configuration_features/features_management/api/superadmin_platform_configuration_features_management.api.ts |
| updateReleaseNote | NOT_VERIFIED — inspect this operation call block | Observed expression SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.NOTE(id); method still requires exact call-block verification | superadmin_platform_configuration_features/features_management/api/superadmin_platform_configuration_features_management.api.ts |
| deleteReleaseNote | NOT_VERIFIED — inspect this operation call block | Observed expression SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.NOTE(id); method still requires exact call-block verification | superadmin_platform_configuration_features/features_management/api/superadmin_platform_configuration_features_management.api.ts |

**Mutation safety evidence:** the structural migration did not modify API request payloads, endpoint constant values, or mutation function bodies except updating import specifiers. Idempotency UUID generation, stable retry behavior, and one-time key lifecycle remain `NOT_VERIFIED` until RBG2 traces each mutation and its caller.

## 7. Permissions and Role Rules

No dedicated permission section was found in the original master contract. Do not add or loosen permissions based on assumptions. Actual guard imports and conditional rendering require RBG2 verification.

Backend authorization is authoritative. Any omitted host session/permission contract is an explicit integration dependency, not permission to infer a role or expose protected fields.

## 8. State Ownership & Architecture Flow

No state ownership section was found in the original feature document. Current state artifacts are listed below; the query/UI-state split requires source verification before modification.

### Files observed in state ownership

| State file | Observed role |
| --- | --- |
| state/SuperadminPlatformConfigurationFeaturesManagementGitkeep | Module-local state artifact; semantics must be confirmed from its exports before changes. |

Server data is expected to remain under the existing TanStack Query integration; the structural move does not change state ownership behavior.

## 9. Offline, Loading, Empty, and Error States

| File | Line | Source evidence |
| --- | --- | --- |
| tests/hooks/useSuperadminPlatformConfigurationFeaturesManagementData.test.tsx | 29 | vi.mocked(featuresApi.fetchFeatures).mockRejectedValue(new Error('offline')); |

The current source scan does not establish a complete offline/reconnect contract. Do not claim offline support from retry handlers alone. If reconnect reconciliation is a product requirement, record it as `CONTRACT_INCOMPLETE` until a verified backend/client contract is supplied.

## 10. Security and PII Rules (Data Masking & Guards)

### Existing forbidden-pattern contract

# superadmin_platform_configuration_features — Forbidden Patterns

The following are forbidden inside this module:

- Cross-feature business imports or sibling-module business utilities.
- Raw `fetch`/`axios` from components.
- Direct TanStack mutations from components.
- Hardcoded backend/API URLs in UI or API wrappers outside URL config.
- Inline query-key arrays when the module query-key registry exists.
- Hardcoded business status literals or currency symbols in JSX.
- Secrets/tokens/passwords/payment data in browser storage.
- `any`, `@ts-ignore`, `@ts-nocheck`, `console.log`.
- Placeholder/fake controls that do not complete a real UI → state/API → feedback → UI loop.
- Snapshot-only or serialization-only tests as the sole proof of a user workflow.
- Raw technical error details shown to users.
- New shared business utilities created merely to reduce duplication.

## Repair discipline
When a violation is found, repair the owning module rather than broadening the blast radius. If a rule genuinely requires application infrastructure, document that dependency before changing it.

## Module-Specific Forbidden Baseline (Rule 40)

- Do not place feature mock data outside this module.
- Do not create duplicate global mock handlers for this module.
- Do not create role-wide business components, stores, APIs, schemas, or utilities for this module.
- Do not import sibling feature business logic; only approved global infrastructure is allowed.
- Do not bypass the module URL config, runtime validation, query-key ownership, cache invalidation, or mutation idempotency requirements.
- Do not hardcode feature UI copy, business status labels, currency symbols, raw theme colors, or arbitrary Tailwind values.


## RBG 2 enforcement notes
- Do not invent host rewrites for `/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management` vs `/superadmin/features`; public route mapping is `NOT_VERIFIED` without host middleware/config.
- Do not silently reconcile `ApiResponse<void>` with `z.null()` without the canonical `apiFetch` type/runtime contract; report `SOURCE_CONFLICT`.
- Do not treat a failed tenant query as an empty tenant list; expose a retryable error state.
- All metadata and destructive release-note interactions must have real mutation paths, visible feedback, and stable idempotency-key lifecycle.


---

## Retained in-module documentation archive

**Original path:** `superadmin_platform_configuration_features/superadmin_platform_configuration_features_documentation/superadmin_platform_configuration_features_rollout_insights_forbidden.md`  
**Disposition:** Historical/supporting documentation retained verbatim for traceability. It is not a separate active module contract unless explicitly stated in the active module documentation.

# Feature Rollouts & Release History — Forbidden Patterns

- Do not place feature data directly inside components, hooks, or stores.
- Do not import another role or business module.
- Do not bypass the module API client to read fixtures directly from UI code.
- Do not use magic API URLs, inline business status maps, or raw financial formatting.
- Do not introduce Recharts or Chart.js; Superadmin analytics use the approved ApexCharts path.

### Implementation evidence scan

| File | Line | Source evidence |
| --- | --- | --- |
| api/superadmin_platform_configuration_features_management.api.ts | 27 | headers: { 'Idempotency-Key': idempotencyKey }, |
| api/superadmin_platform_configuration_features_management.api.ts | 33 | headers: { 'Idempotency-Key': idempotencyKey }, |
| api/superadmin_platform_configuration_features_management.api.ts | 38 | headers: { 'Idempotency-Key': idempotencyKey }, |
| api/superadmin_platform_configuration_features_management.api.ts | 43 | headers: { 'Idempotency-Key': idempotencyKey }, |
| api/superadmin_platform_configuration_features_management.api.ts | 49 | headers: { 'Idempotency-Key': idempotencyKey }, |
| api/superadmin_platform_configuration_features_management.api.ts | 55 | headers: { 'Idempotency-Key': idempotencyKey }, |
| api/superadmin_platform_configuration_features_management.api.ts | 60 | headers: { 'Idempotency-Key': idempotencyKey }, |
| error.tsx | 17 | * @dependencies Uses the existing module logger and approved semantic design tokens; no feature business data is owned here. |

The RBG1 operation changed file locations and import specifiers, not payload schemas or endpoint literals. A clean security assessment is not claimed until RBG2/RBG3 verify storage, logging, authorization boundaries, mutation keys and user-safe error handling.

## 11. Accessibility Requirements (A11y)


### Canonical theme and responsive contract

The authoritative exact token inventory for this leaf is [`superadmin_platform_configuration_features_management_theme_contract.md`](superadmin_platform_configuration_features_management_theme_contract.md). Do not copy or redefine global token mappings here. The global token source (`globals.css` and Tailwind `@theme inline`) is host-owned and not included in this role ZIP, so token definition/mapping existence remains `NOT_VERIFIED_IN_SCOPE`.

Implement focus indicators, keyboard support, semantic labels, sufficient contrast, responsive collapse, and reduced-motion-safe transitions according to `WEB_FRONTEND_UI_UX_DESIGN.md` and the architecture document. Source-level findings are listed in the RBG3 checkpoint; live browser accessibility behavior remains `DEFERRED_TO_HOST_RUNTIME`.

## 12. Background Tasks & Realtime Events

_No matching implementation evidence found in the supplied sub-module. This is `NOT_VERIFIED`, not proof that the behavior is absent._

No background-task contract is inferred from a token match alone. The supplied frontend source may consume real-time host capabilities, but event lifecycle, cleanup, retry and authorization require explicit evidence before behavior changes.

## 13. Feature Flags & Tenant Settings

| File | Line | Source evidence |
| --- | --- | --- |
| api/superadmin_platform_configuration_features_management.api.ts | 2 | import { ReleaseNoteSchema, FeatureFlagSchema } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/schemas/superadmin_platform_configuration_features_management_types.schemas'; |
| api/superadmin_platform_configuration_features_management.api.ts | 7 | import type { SuperadminFeatureHistoryEntry, FeatureFlag, ReleaseNote, SuperadminPlatformConfigurationFeaturesTenant } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/types/superadmin_platform_configuration_features_management.types'; |
| api/superadmin_platform_configuration_features_management.api.ts | 15 | flags: FeatureFlag[]; |
| api/superadmin_platform_configuration_features_management.api.ts | 21 | fetchFeatureFlagHistory: (id: string) => apiFetch<ApiResponse<SuperadminFeatureHistoryEntry[]>>(SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.FLAG_HISTORY(id), { |
| api/superadmin_platform_configuration_features_management.api.ts | 24 | createFeatureFlag: (body: Partial<FeatureFlag>, idempotencyKey: string) => apiFetch<ApiResponse<FeatureFlag>>(SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.FLAGS, { |
| api/superadmin_platform_configuration_features_management.api.ts | 28 | dataSchema: FeatureFlagSchema, |
| api/superadmin_platform_configuration_features_management.api.ts | 30 | updateFeatureFlag: (id: string, body: Partial<FeatureFlag>, idempotencyKey: string) => apiFetch<ApiResponse<FeatureFlag>>(SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.FLAG(id), { |
| api/superadmin_platform_configuration_features_management.api.ts | 34 | dataSchema: FeatureFlagSchema, |
| api/superadmin_platform_configuration_features_management.api.ts | 36 | toggleFeatureFlag: (id: string, idempotencyKey: string) => apiFetch<ApiResponse<FeatureFlag>>(SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.FLAG_TOGGLE(id), { |
| api/superadmin_platform_configuration_features_management.api.ts | 39 | dataSchema: FeatureFlagSchema, |
| api/superadmin_platform_configuration_features_management.api.ts | 41 | deleteFeatureFlag: (id: string, idempotencyKey: string) => apiFetch<ApiResponse<void>>(SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.FLAG(id), { |
| components/features_management_flags_panel/SuperadminPlatformConfigurationFeaturesManagementFlagsPanel.tsx | 1 | // RESPONSIBILITY: Renders/orchestrates SuperadminPlatformConfigurationFeaturesFlagsPanel within its owning Superadmin feature module; no direct backend implementation. |
| components/features_management_flags_panel/SuperadminPlatformConfigurationFeaturesManagementFlagsPanel.tsx | 3 | // RESPONSIBILITY: Renders feature-flag search, status rows, rollout actions, history actions, and toggle controls from parent-owned state. |
| components/features_management_flags_panel/SuperadminPlatformConfigurationFeaturesManagementFlagsPanel.tsx | 7 | import type { SuperadminPlatformConfigurationFeaturesFlagsPanelProps } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/types/superadmin_platform_configuration_features_management_flags_panel.types'; |
| components/features_management_flags_panel/SuperadminPlatformConfigurationFeaturesManagementFlagsPanel.tsx | 12 | * @description Renders the searchable feature-flag list and delegates every mutation/navigation intent to the parent view model. |
| components/features_management_flags_panel/SuperadminPlatformConfigurationFeaturesManagementFlagsPanel.tsx | 16 | export default function SuperadminPlatformConfigurationFeaturesFlagsPanel({ flags, searchQuery, onSearchQueryChange, onManageRollout, onViewHistory, onEditMetadata, onToggle }: SuperadminPlatformConfigurationFeaturesFlagsPanelProps) { |
| components/features_management_flags_panel/SuperadminPlatformConfigurationFeaturesManagementFlagsPanel.tsx | 26 | {t('ui.global_feature_flags_92beef0')} |
| components/features_management_flags_panel/SuperadminPlatformConfigurationFeaturesManagementFlagsPanel.tsx | 45 | {t('ui.no_feature_flags_found')} |
| components/features_management_header/SuperadminPlatformConfigurationFeaturesManagementHeader.tsx | 12 | * @description Displays the module title, subtitle, and tabs that switch between feature flags, release notes, and SaaS tiers. |
| components/features_management_header/SuperadminPlatformConfigurationFeaturesManagementHeader.tsx | 19 | { id: 'FLAGS', label: t('ui.feature_flags_5ba305a'), testId: 'superadmin_platform_configuration_features-header-tab-flags' }, |
| components/features_management_main/SuperadminPlatformConfigurationFeaturesManagementMain.tsx | 4 | import SuperadminPlatformConfigurationFeaturesFlagsPanel from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/components/features_management_flags_panel/SuperadminPlatformConfigurationFeaturesManagementFlagsPanel'; |
| components/features_management_main/SuperadminPlatformConfigurationFeaturesManagementMain.tsx | 38 | isUpdatingFeatureFlagMetadata, |
| components/features_management_main/SuperadminPlatformConfigurationFeaturesManagementMain.tsx | 80 | <SuperadminPlatformConfigurationFeaturesFlagsPanel |
| components/features_management_main/SuperadminPlatformConfigurationFeaturesManagementMain.tsx | 122 | isSubmitting={Boolean(isUpdatingFeatureFlagMetadata)} |
| components/features_management_modals/SuperadminPlatformConfigurationFeaturesManagementFeatureHistoryModal.tsx | 3 | // RESPONSIBILITY: Renders one feature flag's change history from the feature-owned API/query boundary. |
| components/features_management_modals/SuperadminPlatformConfigurationFeaturesManagementFeatureHistoryModal.tsx | 18 | * @description Renders one feature flag's change history from the feature-owned API/query boundary. |
| api/superadmin_platform_configuration_features_management.query_keys.ts | 3 | * @invariant Query identity preserves feature-flag and rollout-tenant resource identity. |
| constants/superadmin_platform_configuration_features_management_ui.constants.ts | 10 | export const SUPERADMIN_FEATURE_FLAG_STATUS_CODES = { ACTIVE: 'ACTIVE', DISABLED: 'DISABLED', COMPLETED: 'COMPLETED' } as const; |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementActions.ts | 3 | // RESPONSIBILITY: Owns release-note publication, feature-flag toggles, and tenant rollout actions for the Superadmin Features module. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementActions.ts | 11 | import type { FeatureFlag } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/types/superadmin_platform_configuration_features_management.types'; |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementActions.ts | 55 | const handleToggle = async (flag: FeatureFlag) => { |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementActions.ts | 58 | title: nextEnabledState ? translate('ui.enable_feature_flag_title') : translate('ui.suspend_feature_flag_title'), |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementActions.ts | 59 | message: nextEnabledState ? translate('ui.enable_feature_flag_message', { name: flag.name }) : translate('ui.suspend_feature_flag_message', { name: flag.name }), |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementActions.ts | 71 | const response = await config.updateFeatureFlagStatus({ id: flag.id, enabled: nextEnabledState, idempotencyKey }); |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementActions.ts | 74 | toast.success(response.message, { id: `feature-flag-status-${flag.id}` }); |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementActions.ts | 76 | toast.error(translate('ui.action_failed_retry'), { id: `feature-flag-status-error-${flag.id}` }); |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementData.ts | 3 | // RESPONSIBILITY: Owns feature flag/release-note server-state query and composes isolated mutation contracts. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementData.ts | 8 | import { useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation'; |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementData.ts | 9 | import { useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation'; |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementData.ts | 23 | * @description Owns feature-flag, release-note, tenant, and history server-state queries plus their mutation contracts. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementData.ts | 37 | const statusMutation = useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation(); |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementData.ts | 38 | const updateMutation = useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation(); |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementData.ts | 47 | updateFeatureFlagStatus: statusMutation.mutateAsync, |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementData.ts | 48 | isUpdatingFeatureFlagStatus: statusMutation.isPending, |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementData.ts | 54 | isUpdatingFeatureFlagMetadata: updateMutation.isPending, |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation.ts | 2 | // RESPONSIBILITY: Owns feature-flag enable/disable mutation and feature-list cache reconciliation. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation.ts | 8 | import type { SuperadminFeatureFlagStatusMutationInput } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/types/superadmin_platform_configuration_features_management_mutation.types'; |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation.ts | 13 | /** Dedicated mutation boundary for toggling a global feature flag. */ |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation.ts | 15 | * @description Wraps feature-flag enable/disable mutations with confirmation-safe query reconciliation. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation.ts | 19 | // DATA FLOW: Feature/API/query inputs → useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation → owning feature view/components. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation.ts | 21 | * @description Owns the feature-local superadmin features feature flag status mutation responsibility and keeps implementation state outside presentation components. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation.ts | 25 | export function useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation() { |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation.ts | 28 | mutationFn: async (input: SuperadminFeatureFlagStatusMutationInput) => { |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation.ts | 29 | const response = await featuresApi.toggleFeatureFlag(input.id, input.idempotencyKey); |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation.ts | 2 | // RESPONSIBILITY: Owns feature-flag update mutation and feature-list cache reconciliation. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation.ts | 8 | import type { SuperadminFeatureFlagUpdateMutationInput } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/types/superadmin_platform_configuration_features_management_mutation.types'; |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation.ts | 13 | /** Dedicated mutation boundary for updating feature-flag rollout data. */ |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation.ts | 15 | * @description Wraps feature-flag update mutations with feature-owned cache reconciliation and idempotent retry behavior. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation.ts | 19 | // DATA FLOW: Feature/API/query inputs → useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation → owning feature view/components. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation.ts | 21 | * @description Owns the feature-local superadmin features feature flag update mutation responsibility and keeps implementation state outside presentation components. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation.ts | 25 | export function useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation() { |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation.ts | 28 | mutationFn: async (input: SuperadminFeatureFlagUpdateMutationInput) => { |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation.ts | 29 | const response = await featuresApi.updateFeatureFlag(input.id, input.body, input.idempotencyKey); |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureHistory.ts | 3 | // RESPONSIBILITY: Owns server-state loading for feature-flag change history and exposes query state to the history view. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureHistory.ts | 12 | * Purpose: Load one feature flag's audit history from the owning feature API boundary. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureHistory.ts | 13 | * Inputs: feature flag identifier. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureHistory.ts | 18 | * @description Load one feature flag's audit history from the owning feature API boundary. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureHistory.ts | 19 | * @dependencies feature flag identifier. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureHistory.ts | 31 | queryFn: () => featuresApi.fetchFeatureFlagHistory(flagId as string), |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureRolloutData.ts | 3 | // RESPONSIBILITY: Owns tenant-list server state for the Feature Flag canary rollout modal. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureRolloutMutation.ts | 14 | * @description Owns the tenant-scoped canary rollout mutation lifecycle for a selected feature flag. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFilteredFlags.ts | 3 | // RESPONSIBILITY: Owns the presentation-derived feature-flag filter so the root view remains layout-only. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFilteredFlags.ts | 6 | import type { FeatureFlag } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/types/superadmin_platform_configuration_features_management.types'; |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFilteredFlags.ts | 11 | * Purpose: Derives the visible feature flags from server data and the local search string. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFilteredFlags.ts | 12 | * Inputs: feature flags and the current search query. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFilteredFlags.ts | 13 | * Output: memoized feature flags matching the search query. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFilteredFlags.ts | 18 | * @description Derives the visible feature-flag list from validated server data and active filters. |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFilteredFlags.ts | 29 | export function useSuperadminPlatformConfigurationFeaturesManagementFilteredFlags(flags: FeatureFlag[], searchQuery: string) { |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementMainViewModel.ts | 18 | import type { FeatureFlag } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/types/superadmin_platform_configuration_features_management.types'; |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementMainViewModel.ts | 38 | const [rolloutFlag, setRolloutFlag] = useState<FeatureFlag \| null>(null); |

If no flag source is found, that means the provided module source did not expose a flag declaration; it does not prove that the product has no host-managed flag system. Flag semantics are `NOT_VERIFIED` unless documented in the master contract or typed configuration.

## 14. Cache Invalidation & Consistency

| File | Line | Source evidence |
| --- | --- | --- |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation.ts | 34 | await queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS.all }); |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation.ts | 34 | await queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS.all }); |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureRolloutMutation.ts | 37 | await queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS.all }); |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureRolloutMutation.ts | 38 | await queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS.tenants }); |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureRolloutMutation.ts | 39 | await queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS.rolloutInsights }); |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementReleaseNoteCreateMutation.ts | 34 | await queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS.all }); |
| hooks/useSuperadminPlatformConfigurationFeaturesManagementReleaseNoteDeleteMutation.ts | 20 | await queryClient.invalidateQueries({ queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_QUERY_KEYS.all }); |
| tests/hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation.test.tsx | 18 | const invalidate = vi.spyOn(client, 'invalidateQueries'); |
| tests/hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation.test.tsx | 32 | const invalidate = vi.spyOn(client, 'invalidateQueries'); |
| tests/hooks/useSuperadminPlatformConfigurationFeaturesManagementReleaseNoteDeleteMutation.test.tsx | 18 | const invalidate = vi.spyOn(client, 'invalidateQueries'); |
| tests/hooks/useSuperadminPlatformConfigurationFeaturesManagementReleaseNoteDeleteMutation.test.tsx | 32 | const invalidate = vi.spyOn(client, 'invalidateQueries'); |

RBG2 must verify each mutation’s invalidated key family, optimistic update/rollback behavior, and list/detail consistency against the existing query-key registry. No cache key was invented during RBG1.

## 15. Migration, Rollback & Edge Cases (AI Warnings)

**Frontend route ownership:** the route entry is physically owned by `superadmin_platform_configuration/platform_configuration_features_management/page.tsx` and resolves to `/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management`. Alias-only page files are not duplicated. Historical compatibility redirects are not specified because the original route-preservation evidence was not included in the supplied archive; compare this physical route with the host route registry before adding a redirect. The current physical route matrix is in `INTEGRATION_GUIDE.md`. Host redirect/API collision checks remain `DEFERRED_TO_HOST_RUNTIME`.

**API/data migration:** no backend API endpoint or request/response contract was intentionally changed in this batch. No database migration evidence is included in the supplied frontend ZIP.

**Source rollback:** restore the pre-RBG1 source snapshot/previous `frontend-superadmin-v4-fix.zip` if the migration must be reverted, including the import graph and directory tree as one unit. Do not roll back only the route shims or only the moved components.

## 16. Test Coverage Map & Quality Gates

**Leaf inventory (2026-12-20, B27 audit):** `91` total files, `46` executable business source files (`> 25` heuristic — **NO SPLIT** inside B27 pending backend contract review with sibling B30 `release_notes`), `25` Vitest test files, `184/184` EN/HI locale keys (`0` Hindi ASCII `...`), **`5/7`** core infra stubs (`extraHost: []`).

- `tests/SuperadminPlatformConfigurationFeaturesManagementBasic.test.tsx`
- `tests/SuperadminPlatformConfigurationFeaturesManagementDevelopmentScenarios.test.ts`
- `tests/SuperadminPlatformConfigurationFeaturesManagementFeatureRolloutVirtualization.test.tsx`
- `tests/SuperadminPlatformConfigurationFeaturesManagementPageSuspenseSkeleton.test.tsx`
- `tests/SuperadminPlatformConfigurationFeaturesManagementSafety.test.tsx`
- `tests/api/SuperadminPlatformConfigurationFeaturesManagementUrlConfig.test.ts`
- `tests/components/SuperadminPlatformConfigurationFeaturesManagementSectionErrorBoundary.test.tsx`
- `tests/constants/SuperadminPlatformConfigurationFeaturesManagementTierMatrixConstants.test.ts`
- `tests/hooks/useSuperadminPlatformConfigurationFeaturesManagementActions.test.ts`
- `tests/hooks/useSuperadminPlatformConfigurationFeaturesManagementData.test.tsx`
- `tests/hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagStatusMutation.test.tsx`
- `tests/hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureFlagUpdateMutation.test.tsx`
- `tests/hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureHistory.test.tsx`
- `tests/hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureRolloutData.test.tsx`
- `tests/hooks/useSuperadminPlatformConfigurationFeaturesManagementFeatureRolloutMutation.test.tsx`
- `tests/hooks/useSuperadminPlatformConfigurationFeaturesManagementFilteredFlags.test.ts`
- `tests/hooks/useSuperadminPlatformConfigurationFeaturesManagementMainViewModel.test.ts`
- `tests/hooks/useSuperadminPlatformConfigurationFeaturesManagementReleaseNoteCreateMutation.test.tsx`
- `tests/hooks/useSuperadminPlatformConfigurationFeaturesManagementReleaseNoteDeleteMutation.test.tsx`
- `tests/hooks/useSuperadminPlatformConfigurationFeaturesManagementUnsavedChangesGuard.test.tsx`
- `tests/mocks/scenarios/SuperadminPlatformConfigurationFeaturesManagementMockScenarios.test.ts`
- `tests/schemas/SuperadminPlatformConfigurationFeaturesManagementFeatureMetadataSchema.test.ts`
- `tests/utils/SuperadminPlatformConfigurationFeaturesManagementDateUtils.test.ts`
- `tests/utils/SuperadminPlatformConfigurationFeaturesManagementFormApiErrors.test.ts`
- `tests/utils/SuperadminPlatformConfigurationFeaturesManagementFormatters.test.ts`

Unit/hook/safety/virtualization/scenario tests run under Vitest + RTL (`npx vitest run src/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/tests`). Live backend integration, OpenAPI contract checks, and Playwright browser E2E remain open (real-time browser verification waived by user).

## 17. Architecture Exceptions (ADRs)

No `// architecture-exception:` marker was found in this leaf during this static scan. This does not approve cross-feature adapter imports; the role-shell dependency placement is tracked as `BLOCKED_BY_SUPPLIED_CONTRACT` because host infrastructure is outside the ZIP.

The role-level layout/navigation dependencies remain visible in imports because the supplied ZIP does not include the host application tier. Their placement cannot be silently changed or fabricated; the corresponding dependency finding remains `BLOCKED_BY_SUPPLIED_CONTRACT` until the authorized host contract is resolved.


### v18 explicit infrastructure exceptions

- Dynamic virtual list position/height styles, when present, are generated from TanStack Virtual measured geometry. Semantic token classes still control colors, spacing and focus. Static inline business styling is not permitted.
- Static loading placeholders may use fixed positional keys because they are not reorderable server entities. Stable backend identifiers remain required for data rows.
- Form-library `register` attribute spreads target primitive HTML inputs; no blind business-component prop forwarding is allowed.
- Next.js active navigation shells may use a client boundary for `usePathname`; ownership and mutable business state remain inside the feature leaf.

## 18. Known Contract Gaps & Bug Log

- **Backend / OpenAPI contract gap:** Paired backend exists at `backend/src/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/` (7 routes under `/api/v1/superadmin/features`). Live PostgreSQL/Redis runtime and OpenAPI HTTP verification remain `DEFERRED_TO_HOST_RUNTIME`.
- **>25 file split decision & `release_notes` overlap:** Leaf has `46` business source files (`> 25` heuristic). All feature-flag CRUD, history, rollout, tier matrix, and notes routes currently live under `/superadmin/features` with a single query-key invalidation family; sibling `B30` (`platform_configuration_release_notes`) owns the dedicated `NOTES` destination route (`DESTINATION_1`). **NO SPLIT** performed inside B27 — confirm whether inline `ReleaseNotesPanel`/note mutations should be retired or decoupled once backend OpenAPI contracts are verified.
- **Host stubs (`5/7` strictly 1:1):** `contracts/host-stubs.d.ts` declares `@/lib/api`, `@/lib/usePermissions`, `@/lib/logger`, `@/components/ui/Feedback/ConfirmProvider`, and `@/components/ui/Tooltip` with `extraHost: []`.
- **Dynamic virtualizer inline style:** `FeatureRolloutModal.tsx` uses inline `transform`/`height` strictly for `@tanstack/react-virtual` measured geometry (explicitly allowed in Section 17).
- **Dev harness locale:** `tests/harness/SuperadminPlatformConfigurationFeaturesManagementDevelopmentHarness.tsx` hardcodes `locale="en"` (test/dev harness only; production inherits host `NextIntlClientProvider`).
- **Scope/isolation verification:** Real-time browser/Playwright verification is waived by the user; static checks, Vitest, ESLint, `i18n:merge`, and `tsc --noEmit` cover source and unit boundaries only.

Any endpoint, DTO field, response envelope, permission, flag or mutation behavior not evidenced in the actual URL config, API facade, Zod schema, TypeScript types, feature specification or mock fixtures must remain `NOT_VERIFIED`. The structural migration did not invent such contracts.

## 19. Rule Compliance Checklist (35+ Verification Items)

The following 35 checks describe the status at this RBG1 checkpoint. `NOT_VERIFIED` is intentionally distinct from `PASS`; the checklist must be refreshed after the later RBGs and final Section 43P gate.

| # | Control | Status | Evidence / next verification |
| --- | --- | --- | --- |
| 1 | Domain root quarantine | PASS | Root page is compatibility redirect; master trio retained. |
| 2 | Canonical leaf name | PASS | `features_management/` is the terminal feature leaf. |
| 3 | Canonical category names | PASS | Mapped to standard category directory names in migration manifest. |
| 4 | Centralized URL config location | PASS | config/superadmin_platform_configuration_features_management.url_config.ts |
| 5 | Feature documentation trio present | PASS | Generated under this leaf at RBG1. |
| 6 | Ambient host stubs present | PASS | Generated from normative architecture stub contract. |
| 7 | Import paths resolve inside supplied role ZIP | PASS | RBG1 AST rewrite report: 0 unresolved internal role aliases. |
| 8 | Relative import resolution | PASS | RBG1 AST rewrite report: 0 unresolved relative imports. |
| 9 | TypeScript/TSX parser syntax | PASS | RBG1 AST parser report: 0 parser diagnostics before route shim generation; post-swap recheck pending. |
| 10 | Legacy route entry preserved | PASS | Old filesystem route has a redirect shim. |
| 11 | Query-string preservation | PASS | Root shim appends all values from typed searchParams. |
| 12 | API endpoint strings unchanged | PASS | The migration changes import/path names only; endpoint constant content was copied verbatim. |
| 13 | API envelope contract | NOT_VERIFIED | Requires source-to-normative envelope/type verification in RBG2. |
| 14 | Mutation idempotency key lifecycle | NOT_VERIFIED | Requires operation-by-operation lifecycle audit in RBG2. |
| 15 | No guessed API endpoints or fields | PASS | No endpoint or DTO fields were introduced by the structural migration. |
| 16 | Query-key registry | NOT_VERIFIED | See exact registry evidence above; invalidation semantics audited in RBG2. |
| 17 | Mutation cache invalidation | NOT_VERIFIED | Evidence captured above; semantics not yet re-audited. |
| 18 | Mutable mock state | NOT_VERIFIED | Mutable scenario behavior is audited in RBG3. |
| 19 | Unit/component test adequacy | NOT_VERIFIED | Test files inventoried; execution and assertions are deferred to RBG3/host. |
| 20 | Standalone test harness | NOT_VERIFIED | Standalone bootstrap/harness verification remains in RBG3. |
| 21 | WCAG 2.2 AA keyboard behavior | NOT_VERIFIED | Dedicated accessibility audit remains in RBG3. |
| 22 | Semantic theme tokens | NOT_VERIFIED | Token parity/forbidden-value scan remains in RBG3. |
| 23 | Dark/light theme contrast | NOT_VERIFIED | Theme contract exists; runtime contrast verification remains in RBG3/host. |
| 24 | Responsive layout breakpoints | NOT_VERIFIED | Responsive verification remains in RBG3/host. |
| 25 | Loading/empty/error/recovery states | NOT_VERIFIED | Source docs excerpt recorded; control-by-control verification remains in RBG2/RBG3. |
| 26 | Localized EN/HI parity | NOT_VERIFIED | Locale files moved; exact key parity scan is scheduled for RBG4. |
| 27 | Component line ceilings | NOT_VERIFIED | Full file ceiling scan remains in RBG4. |
| 28 | Hook/store/schema/API line ceilings | NOT_VERIFIED | Full file ceiling scan remains in RBG4. |
| 29 | Barrel-file prohibition | NOT_VERIFIED | Full no-index recheck remains in RBG4. |
| 30 | No cross-feature business imports | BLOCKED_BY_SUPPLIED_CONTRACT | Role shell and navigation adapter placement conflicts with module isolation; do not invent host infrastructure. |
| 31 | External dependency budget | NOT_VERIFIED | Dependency-edge classification remains open under SA-003. |
| 32 | Security/PII storage rules | NOT_VERIFIED | Requires RBG2/RBG3 source audit; no security posture is inferred. |
| 33 | Functional closure of interactive controls | NOT_VERIFIED | Action trace in frozen inventory will be repaired/audited in RBG2/RBG3. |
| 34 | Performance/debounce budgets | NOT_VERIFIED | Coupon/Plans/Reports debounce fixes are RBG2. |
| 35 | Feature ZIP portability 8/8 | NOT_VERIFIED | Source leaf now has categories, docs and stubs; runtime/test portability still needs RBG3 and final gate. |

## 20. Standalone Run, Mock & Test Harness

**Canonical leaf path:** `src/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/` (archive-relative path: `frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/`).

### Source-present standalone assets

| Artifact | Evidence / status |
| --- | --- |
| Vitest/RTL test source | `19` TypeScript/TSX test files are present; execution is `NOT_VERIFIED_IN_SCOPE` because the supplied archive has no host root package manifest, installed Vitest, or host TypeScript config. |
| Module-owned MSW handlers | `1` handler file(s) present in this leaf. |
| Module-owned fixtures/data | `1` fixture/data file(s) present in this leaf. |
| Harness wrapper | `tests/harness/SuperadminPlatformConfigurationFeaturesManagementHarness.tsx` — local `NextIntlClientProvider` and `QueryClientProvider` wrapper. |
| Harness/bootstrap | `tests/harness/SuperadminPlatformConfigurationFeaturesManagementHarnessBootstrap.ts` — registers the owning leaf's handlers and exposes start/reset/stop plus isolated QueryClient functions. |
| Scenario contract | `mocks/scenarios/superadmin_platform_configuration_features_management.scenarios.ts` — explicit ACTIVE, EMPTY, SERVER_500, TIMEOUT, UNAUTHORIZED response scenarios; ACTIVE/EMPTY payloads are passed from this leaf's fixtures rather than invented here. |
| Scenario regression tests | `1` focused file(s) under `tests/mocks/scenarios/`; source-authored, runner execution not verified. |
| Host stubs | `contracts/host-stubs.d.ts` is intended for isolated type compatibility only; it is not an implementation of host runtime services. |

### Endpoint and scenario selection

- **Primary configured API endpoint for the scenario harness:** `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.BASE` in `config/superadmin_platform_configuration_features_management.url_config.ts`. The API literal remains owned by the config; do not hardcode a parallel copy in production modules.
- **Test scenario query:** append `?__mockScenario=ACTIVE`, `EMPTY`, `SERVER_500`, `TIMEOUT`, or `UNAUTHORIZED` to that configured endpoint when the feature's scenario handler is installed by the test server. The scenario override is a test/mock facility and does not modify the production API URL or assume the host has enabled runtime scenario toggles.
- **Role/auth fixture:** no host credentials or verified session-claim payload was supplied. Use the host's approved Superadmin test identity; do not invent credentials or treat the API-level 401 scenario as proof of all route-guard behavior.

### Host verification commands (not executed in this environment)

```bash
npm run test -- src/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/tests
npx tsc --noEmit
npm run lint
```

These commands require the target host project root, its locked dependencies and its real alias/provider configuration. Source parser/import checks are not substitutes for a semantic host typecheck or test execution.



### v18 isolated validation

The root `isolated-validation` adapter supplies documented host primitives for source tests only. It is not a production session/authentication implementation. Each leaf was also checked independently against its own `contracts/host-stubs.d.ts`; per-leaf results are in `validation-evidence/standalone-typechecks.json`.


Browser scenario entry: `tests/harness/SuperadminPlatformConfigurationFeaturesManagementDevelopmentHarness.tsx`. The host serves mockServiceWorker.js; scenario overrides execute only original module handlers through MSW getResponse. Gyms Detail requires a fixture gymId prop.

## 21. Module Portability & Host Integration Guide

1. **Folder transfer:** copy `src/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/` as the autonomous leaf. Keep the role-domain master docs and any compatibility route shim in the containing archive when the documented route-preservation matrix requires them; do not pull sibling feature business code into this leaf.
2. **Core contracts:** provide the verified host API transport, auth/session and permission providers, logger/error-monitoring adapter, socket/display-value adapters where used, zero-business UI primitives, `next-intl` messages/provider, Tailwind semantic token mapping, and TanStack Query provider. `contracts/host-stubs.d.ts` is type-only and must not be mistaken for runtime implementations.
3. **Route and URL configuration:** preserve `config/superadmin_platform_configuration_features_management.url_config.ts` and the exported `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API` contract exactly. Confirm the host's route prefix and rewrite behavior against the route-preservation matrix; endpoint literals must not be rewritten by inference.
4. **Verification and mocks:** run the leaf tests, the focused mock scenario regression file, `npx tsc --noEmit`, lint and the owning Playwright E2E suite in the actual host. Confirm mutable fixture reset between tests and inspect all five scenario outcomes. Authenticated browser checks remain `DEFERRED_TO_HOST_RUNTIME` until a host base URL, approved storage state and browser runner exist.



### v18 external dependency manifest


| Approved host file |
|---|
| @/lib/api |
| @/components/ui/Tooltip |
| @/components/ui/Feedback/ConfirmProvider |
| @/lib/logger |

Deleting this leaf requires removing its route registration/navigation entry only; no sibling business source imports it. Framework libraries are pinned by the isolated validation lockfile.

## 22. Deliverables & Version History (8/8 Portability Score)

**Current version:** `5` (Superadmin frontend repair, RBG4 checkpoint, 2026-10-23). **Commit:** `not produced in this source-only environment`.

**Portability score:** `NOT_YET_VERIFIED`; target required by the normative architecture is **8/8** before final delivery. The following criteria must be evidenced at the final gate:

| Criterion | Current status |
| --- | --- |
| ZIP self-sufficiency and standalone compilation | `NOT_VERIFIED_IN_SCOPE` — host package manifest, root tsconfig and installed dependencies are not supplied. |
| Zero cross-module business imports | `BLOCKED_BY_SUPPLIED_CONTRACT` where the route/navigation/role-shell adapter boundary remains unresolved; see the dependency and route matrices. |
| Mock parity and scenario completeness | `SOURCE_ADDED; EXECUTION_NOT_VERIFIED` — fixture-backed ACTIVE/EMPTY plus SERVER_500, TIMEOUT and UNAUTHORIZED scenario handlers and tests are present; Vitest is unavailable here. |
| Standalone harness/bootstrap | `SOURCE_ADDED; EXECUTION_NOT_VERIFIED` — provider harness and module-owned MSW lifecycle bootstrap are present. |
| Theme-token integrity | `STATIC_SCAN_CLEAN_FOR_RAW_COLORS_AND_SEMANTIC_OPACITY`; host `globals.css` / `@theme inline` mapping remains `NOT_VERIFIED_IN_SCOPE`. |
| Loading/empty/error states and recovery | `SOURCE_AUDITED; HOST_VISUAL_VERIFICATION_DEFERRED` — verify each state and recovery interaction in host runtime. |
| Mutation idempotency and duplicate-action safety | `67/67` scoped state-changing call sites had `Idempotency-Key`; duplicate-action behavior still requires feature/host execution evidence. |
| Responsive breakpoints and no horizontal overflow | `DEFERRED_TO_HOST_RUNTIME` — static class inspection does not prove no overflow at required viewport widths. |


### Revision history

| Version/Batch | Date | Author | Change | Verification |
|---|---|---|---|---|
| RBG4 | 2026-10-23 | AI repair | Moved feature-owned constants/query-key/filter configuration into canonical leaf `config/`; normalized three debounce hook and test filenames; refreshed source dependency/state comments and version references. | Static path/import parse and source scans are clean; host typecheck, unit tests and browser runtime remain deferred. |
| RBG3 | 2026-10-23 | AI repair | Added module-local harness/bootstrap, fixture-backed five-scenario handlers/tests, accessibility/touch-target fixes and refreshed host-verification guidance. | Source parsing and static checks clean; runtime execution not verified. |
| RBG2 | 2026-10-23 | AI repair | Added server-search debounce, canonical URL config exports/placement, API envelope generic corrections, and localized feature-rollout error feedback. | Static source/import checks clean; host tests/runtime not verified. |
| RBG1 | 2026-10-23 | AI repair | Created autonomous leaf documentation trio, host stubs, preserved route compatibility shims and corrected local mock paths. | Structural/static checks clean for verified scope; Gym/System Ops route/ownership exceptions remain blocked by supplied contract. |

### Retained parent contract sections for detailed business context

The domain-level master documents remain authoritative for long-form user flows, existing API narratives, business edge cases, and module-specific constraints. The exact source excerpts incorporated above are from `superadmin_platform_configuration_features_features.md`; consult that master file before making changes where this leaf contract identifies a gap.


### Additive schema artifact (RBG-4)
- `schemas/superadmin_platform_configuration_features_management_feature_metadata.schemas.ts`: React Hook Form v7 + Zod schema for feature metadata `name` and `description`; required-name message is supplied by the owning locale. The metadata modal uses the schema and allowlisted backend 400 field mapping.

## Feature Rollout Tenant-List Virtualization

The Feature Flag rollout dialog uses `@tanstack/react-virtual` (approved dependency, major version 3) when the filtered tenant list exceeds 50 rows. Search, displayed result counts, and Select All operate on the complete filtered tenant array; virtualization only limits the number of mounted row controls. The virtualized list uses dynamic inline geometry solely for the virtualizer's measured total scroll extent and row offsets/heights, because those values are runtime measurements that semantic Tailwind tokens cannot express. Lists of 50 or fewer tenants retain the standard non-virtualized row layout. Existing loading, error/retry, empty-state, selection, unsaved-change, and mutation flows remain in place.



### RBG-04 local boundary isolation (v14)
Feature-local route suspense skeletons, error UI boundaries and Next.js error prop contracts are owned in this leaf rather than imported from `platform_shell_layout`. The root role layout remains responsible for global provider composition. New user-facing messages are stored in this leaf’s EN/HI locale files.

### v18 source repair record

Canonical schema/type/constant casing and imports, error-message privacy, explicit cache reconciliation, early-return rendering and standalone host contracts were repaired where applicable. Root evidence records executed checks and outstanding release verification; no 8/8 runtime score is claimed.



### V19-Audit

- Enforced Rule 11 backend route ownership by moving `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_MANAGEMENT_API.TENANTS` to `/superadmin/features/tenants` and updated [SuperadminPlatformConfigurationFeaturesManagementUrlConfig.test.ts](tests/api/SuperadminPlatformConfigurationFeaturesManagementUrlConfig.test.ts).
- Added explicit `method: 'GET'` on all read endpoints in `api/superadmin_platform_configuration_features_management.api.ts`, populated `error` on `ApiFailure` responses across MSW handlers and scenarios, and replaced magic HTTP status literals in scenarios with `StatusCodes`.
- Added static Next.js `Metadata`, upgraded `error.tsx` and `not-found.tsx` headings to `<h1>` with sanitized error logging (`{ name, digest }`), and added [SuperadminPlatformConfigurationFeaturesManagementSectionErrorBoundary.tsx](components/SuperadminPlatformConfigurationFeaturesManagementSectionErrorBoundary.tsx) wrapping the feature tabs panel in `SuperadminPlatformConfigurationFeaturesManagementMain.tsx`.
- Removed raw color scales (`orange-500`, `emerald-500`, `slate-100`, `white/10`), gradients, and hex color literals from the header, tier matrix, and release-notes composer; normalized semantic tokens (`text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-danger-text`, `text-success-text`, `text-warning-text`, `border-border-input`, `border-border-focus`, `border-danger-border`, `border-success-border`, `ring-focus-ring`), set all dialogs/drawers to `z-30`, removed inline JSX IIFEs and cascading `useEffect` `setState` in `FeatureRolloutModal.tsx`, added `min-h-11` tab targets, and added a `375x812` mobile viewport E2E check.

### Backend Parity Note (Unit 21 Audit — 2026-12-23)

- **Implemented live owner (`platform-configuration-features-management` — 7 routes under `/api/v1/superadmin/features`):**
  - `GET /` (`{ flags, notes }`, `?format=rag` escaped PII-free; `notes` is a read-only same-DB projection of `MASTER_DB.platform_release_notes`).
  - `GET /tenants` (static route; read-only same-DB projection of active `MASTER_DB.platform_gyms`, zero owner PII).
  - `GET /flags/:id/history` (reads `audit_logs` + `users.full_name`, zero email or raw JSON secrets).
  - `POST /flags`, `PATCH /flags/:id`, `POST /flags/:id/toggle`, `DELETE /flags/:id` (all 4 enforce `@Idempotent()` durable PG replay, `SELECT ... FOR UPDATE`, `FK_plat_ff_gyms_gym_id`-backed canary override rows via `UQ_plat_ff_key_gym_id`, `23505 -> 409`, and `data: null` on `DELETE`).
- **Sibling Ownership Boundary (`Rule 0A.2` / `Rule 39A`):** `POST/PATCH/DELETE /superadmin/features/notes` are intentionally NOT mounted inside `features-management` because `platform_release_notes` write ownership belongs to sibling Unit 23 (`platform-configuration-release-notes`). Active `Main.tsx` already navigates the `NOTES` tab to `DESTINATION_1`. Legacy unused `createReleaseNote`/`updateReleaseNote`/`deleteReleaseNote` client helpers & hooks remain flagged for coordinated cleanup during Unit 23.
- **Unit 21 FE fixes applied:** fixed `useSuperadminPlatformConfigurationFeaturesManagementFeatureRolloutMutation.ts` to invalidate `scopedAll`/`scopedTenants`/`scopedRolloutInsights` (instead of unscoped keys), localized `'Failed to load feature history'` in `useSuperadminPlatformConfigurationFeaturesManagementFeatureHistory.ts`, removed `'Feature flag created successfully'` fallback in `useSuperadminPlatformConfigurationFeaturesManagementMainViewModel.ts`, and normalized Hindi `"फ़ीचर फ़्लैग"` terminology in `locales/superadmin_platform_configuration_features_management_hi.json`.
- **Unit 21 code-level audit refresh (`2026-12-28`):** Added `/api/v1` prefix to `SUPERADMIN_PLATFORM_CONFIGURATION_FEATURES_API_BASE` in `url_config.ts`, `UrlConfig.test.ts`, and `superadminMockHandlers.ts` (regex route matching, `400`/`404`/`409`, removed fake `currentFeatureFlags[0]`, `currentReleaseNotes[0]`, and `history['f1']` fallbacks), migrated 3 direct `'sonner'` imports/mocks (2 hooks + 1 test) to `@/lib/toast` (`host-stubs.d.ts` `6/7` infra families), added `StatusCodes.CREATED` on POST + `404` on unknown DELETE ID in feature MSW handlers, and added `ResponseInterceptor` JSON + PII-free `?format=rag` BE contract test. Live PG, Redis, and browser execution remain `DEFERRED_TO_HOST_RUNTIME`.
