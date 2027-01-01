---
role: superadmin
domain: superadmin_platform_configuration
submodule: platform_configuration_release_notes
version: 18
source_contract: v14 verified repository files
status: SOURCE_REPAIRED_STATIC_VERIFIED
---
# platform_configuration_release_notes — contract and source map

## 1. Scope and Non-Scope (Module Purpose, System Context & Dependencies)

Independent release-note publishing, deletion and list recovery using the source combined-read response and note mutation endpoints. Superadmins use this workspace within the existing server-provided role scope. Components, contracts, API calls, query state, mocks and tests remain owned by this leaf. Backend permission enforcement and host runtime integration are outside this source-only evidence boundary.

## 2. Screen Inventory & Component Responsibility Map
One independently routable screen: platform_configuration_release_notes


### v18 physical component inventory


| Owned component | Source responsibility |
|---|---|
| components/SuperadminPlatformConfigurationReleaseNotesMain.tsx | Renders Superadmin Platform Configuration Release Notes Main using its declared props and feature-local hooks. |
| components/features_management_release_notes_panel/SuperadminPlatformConfigurationReleaseNotesPanel.tsx | Renders/orchestrates SuperadminPlatformConfigurationFeaturesReleaseNotesPanel within its owning Superadmin feature module; no direct backend implementation. |

## 3. Navigation Contract & User Flows
Canonical `/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes`; legacy tab URLs are handled in previous leaf.

## 4. API Contract & UI Data Requirements
Source-verified endpoints owned strictly by `config/superadmin_platform_configuration_release_notes.url_config.ts`:
- `SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_API.BASE` = `'/superadmin/release-notes'` (`GET`, `POST`)
- `SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_API.NOTE(id)` = `` `/superadmin/release-notes/${encodeURIComponent(id)}` `` (`PATCH`, `DELETE`)

*(Replaces stale v18 documentation table that previously referenced `/superadmin/features/*`.)*

Response types: `types/superadmin_platform_configuration_release_notes.types.ts`, `types/superadmin_platform_configuration_release_notes_release_notes_panel.types.ts`, `types/superadmin_platform_configuration_release_notes_ui.types.ts`.

Validation schemas: `schemas/superadmin_platform_configuration_release_notes_api.schemas.ts`, `schemas/superadmin_platform_configuration_release_notes_types.schemas.ts`, `schemas/superadmin_platform_configuration_release_notes_ui.schemas.ts`.

## 5. Query Key Registry & Server State
`api/superadmin_platform_configuration_release_notes.query_keys.ts` exports `SuperadminPlatformConfigurationReleaseNotesScope`, `buildSuperadminPlatformConfigurationReleaseNotesScopeKey`, `scopedAll`, and `scopedNotes` wired via `usePermissions().user` in `hooks/useSuperadminPlatformConfigurationReleaseNotesPage.ts`. Isolated from sibling cache ownership.

## 6. Mutation Inventory & Lifecycle Operations
Existing operations only. Any state-changing action must use original method and UUIDv4 Idempotency-Key.

## 7. Permissions and Role Rules
Superadmin visibility as existing; server authorization must be verified with host backend.

## 8. State Ownership & Architecture Flow
Own TanStack query identity and local UI state; never imports sibling feature state.

## 9. Offline, Loading, Empty, and Error States
Pending/error/empty/retry are local; host network reconnection remains DEFERRED_TO_HOST_RUNTIME.

## 10. Security and PII Rules (Data Masking & Guards)
No secrets in URLs, no PII persistence, preserve original validation/mutation payloads.

## 11. Accessibility Requirements (A11y)
Accessible labels, keyboard links, 44px touch targets, focus-ring and reduced-motion tokens.

## 12. Background Tasks & Realtime Events
No background work added.

## 13. Feature Flags & Tenant Settings
No feature flags invented.

## 14. Cache Invalidation & Consistency
Local mutation hooks invalidate their local query identity; host verification deferred.

## 15. Migration, Rollback & Edge Cases (AI Warnings)
Original v14 ZIP is immutable; new sibling routes are additive with legacy compatibility.

## 16. Test Coverage Map & Quality Gates
**B30 current inventory:** **40** total files, **20** executable business source files (`components/hooks/api/state/types/schemas/constants/utils`, within `5–20` target — **NO SPLIT**), **4** Vitest spec files (**14/14** tests), **183/183** EN/HI locale keys.
- `tests/SuperadminPlatformConfigurationReleaseNotesMainContract.test.ts`
- `tests/SuperadminPlatformConfigurationReleaseNotesDevelopmentScenarios.test.ts`
- `tests/SuperadminPlatformConfigurationReleaseNotesSafety.test.tsx` *(added in B30: HI localized Zod validation errors, SectionErrorBoundary `aria-labelledby` + sanitized `logger.error`, 5xx/SQL/ORM masking, scoped query keys)*
- `tests/components/SuperadminPlatformConfigurationReleaseNotesMain.test.tsx`

Live browser/Playwright checks were waived by the user; paired backend owner `platform-configuration-release-notes` verified at code level in Unit 23 (2026-12-28). Live DB/Redis/browser checks remain `DEFERRED_TO_HOST_RUNTIME`.

## 17. Architecture Exceptions (ADRs)
Internal source symbols copied/renamed under Strict WET; no sibling imports.


### v18 explicit infrastructure exceptions

- Dynamic virtual list position/height styles, when present, are generated from TanStack Virtual measured geometry. Semantic token classes still control colors, spacing and focus. Static inline business styling is not permitted.
- Static loading placeholders may use fixed positional keys because they are not reorderable server entities. Stable backend identifiers remain required for data rows.
- Form-library `register` attribute spreads target primitive HTML inputs; no blind business-component prop forwarding is allowed.
- Next.js active navigation shells may use a client boundary for `usePathname`; ownership and mutable business state remain inside the feature leaf.

## 18. Known Contract Gaps & Bug Log
### B30 Fresh Audit & Source Repair Log (`features` branch, `59275dfa`, 2026-12-20)
- **Inventory:** `40` total files, `20` executable business source files (`5–20` target — **NO SPLIT**), `4` Vitest spec files, `183/183` EN/HI locale keys (`0` Hindi ASCII `...`; `currency.locale = "hi-IN"` is an approved BCP-47 tag).
- **Host stub contract (`contracts/host-stubs.d.ts`):** trimmed/synced strictly **1:1 (`5/7`, `extraHost: []`)** (`@/lib/api`, `@/lib/usePermissions`, `@/lib/logger`, `@/lib/toast`, `@/components/ui/Feedback/ConfirmProvider`).
- **Fixed in B30:**
  - `api_fetch.api.ts`: typed with explicit `ApiFetchOptions`.
  - `FormApiErrors.ts`: added `StatusCodes`, `UNSAFE_ERROR_PATTERN`, and `sanitizeSuperadminPlatformConfigurationReleaseNotesMessage` masking `5xx`/empty/SQL/ORM/stack leaks in both `create...FormApiError` and `apply...FormApiErrors` (including per-field `validationErrors`).
  - `query_keys.ts` & `usePage.ts`: added `scopedAll`/`scopedNotes` via `usePermissions().user`, localized RHF `zodResolver` validation messages in EN/HI (previously hardcoded English!), extracted `useSuperadminPlatformConfigurationReleaseNotesUnsavedGuard.ts` (`beforeunload` protection for dirty drafts, bringing `usePage.ts` to `145/150` lines), added double-submit guards (`isPending`/`deletingNoteId`), fail-closed `confirm().catch(() => false)`, empty `response.message` toast fallbacks, and sanitized query error messages.
  - UI/Token/A11y fixes: `superadmin-page-title` → `text-page-title font-bold` (`Main.tsx`), `border-danger-border` → `border-border` (`Main.tsx`, `SectionErrorBoundary.tsx`, `error.tsx`), `text-text-muted` → `text-text-secondary` + conditional `aria-describedby` + `aria-busy` + `lg:sticky lg:top-24` + `min-w-0`/`break-words` (`ReleaseNotesPanel.tsx`), `useId()` `aria-labelledby` + `<h2>` (`SectionErrorBoundary.tsx`), `min-w-0 max-w-full overflow-x-hidden` (`PageSuspenseSkeleton.tsx`), `min-w-11` (`error.tsx`, `not-found.tsx`).
  - Locale fix: HI `"saving": "सहेजा जा रहा है..."` → `"सहेजा जा रहा है…"`.
  - Tests & harnesses: `text-primary` → `text-text-primary` (`DevelopmentHarness.tsx`), magic HTTP → `StatusCodes` (`Main.test.tsx`, `DevelopmentScenarios.test.ts`), mocked `@/lib/usePermissions` to eliminate unhandled `/frontend_auth/auth/token` MSW errors, added `SuperadminPlatformConfigurationReleaseNotesSafety.test.tsx`.
- **Open gaps:**
  - **Shared locale namespace (`B27` ↔ `B30`):** RESOLVED in `B40` — `locales/platform_configuration_release_notes_{en,hi}.json` and all 7 `useTranslations` call sites now use the dedicated namespace `superadmin_platform_configuration_release_notes`.
  - **Combined read schema:** `GET /api/v1/superadmin/release-notes` returns `{ flags, notes }` via `SuperadminPlatformConfigurationFeaturesListDataSchema`, matching BE `SuperadminReleaseNotesReadRepository.listFlagsProjection` 1:1 (verified in Unit 23, 2026-12-28).
  - Unit 23 refresh (2026-12-28): URL config aligned to `/api/v1/superadmin/release-notes`, `'sonner'` migrated to `@/lib/toast`, `host-stubs.d.ts` updated (`5/7`), MSW `400`/`404`/`201` aligned, `superadminMockHandlers.ts` fake fallbacks removed. Live DB/Redis/OpenAPI/browser checks remain `DEFERRED_TO_HOST_RUNTIME`.

## 19. Rule Compliance Checklist (35+ Verification Items)
Full source graph, file ceilings, URL config, docs, locales and harness checked before delivery.

## 20. Standalone Run, Mock & Test Harness
`tests/harness/bootstrap.ts` creates isolated QueryClient; local fixture contract is tested in this leaf.


### v18 isolated validation

The root `isolated-validation` adapter supplies documented host primitives for source tests only. It is not a production session/authentication implementation. Each leaf was also checked independently against its own `contracts/host-stubs.d.ts`; per-leaf results are in `validation-evidence/standalone-typechecks.json`.


Browser scenario entry: `tests/harness/SuperadminPlatformConfigurationReleaseNotesDevelopmentHarness.tsx`. The host serves mockServiceWorker.js; scenario overrides execute only original module handlers through MSW getResponse. Gyms Detail requires a fixture gymId prop.

## 21. Module Portability & Host Integration Guide
Host supplies @/lib/api, UI primitives, next-intl messages and Next.js App Router.


### v18 external dependency manifest


| Approved host file |
|---|
| @/lib/api |
| @/components/ui/Feedback/ConfirmProvider |

Deleting this leaf requires removing its route registration/navigation entry only; no sibling business source imports it. Framework libraries are pinned by the isolated validation lockfile.

## 22. Deliverables & Version History (8/8 Portability Score)
v15 corrective five-gate decomposition from source-proven v14.

### v18 source repair record

Canonical schema/type/constant casing and imports, error-message privacy, explicit cache reconciliation, early-return rendering and standalone host contracts were repaired where applicable. Root evidence records executed checks and outstanding release verification; no 8/8 runtime score is claimed.



### V19-Audit

- **Rule 11 Repair (P0):** Removed cross-submodule endpoint leakage (`/superadmin/gyms`, `/superadmin/features/*`) from `config/superadmin_platform_configuration_release_notes.url_config.ts` and nested route/endpoint re-exports; aligned `SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_API` strictly to `/superadmin/release-notes` (`BASE` and `NOTE(id)`).
- Updated `src/lib/superadminMockHandlers.ts`, [superadmin_platform_configuration_release_notes.api.ts](api/superadmin_platform_configuration_release_notes.api.ts), [SuperadminPlatformConfigurationReleaseNotesMockHandlers.ts](mocks/handlers/SuperadminPlatformConfigurationReleaseNotesMockHandlers.ts), and [SuperadminPlatformConfigurationReleaseNotesMainContract.test.ts](tests/SuperadminPlatformConfigurationReleaseNotesMainContract.test.ts) to use `/superadmin/release-notes` cleanly with explicit HTTP verbs (`fetchReleaseNotes`, `createReleaseNote`, `updateReleaseNote`, `deleteReleaseNote`), explicit `method` options, UUIDv4 idempotency headers, `StatusCodes`, and `error` fields on `ApiFailure` payloads.
- Added [SuperadminPlatformConfigurationReleaseNotesPageSuspenseSkeleton.tsx](components/SuperadminPlatformConfigurationReleaseNotesPageSuspenseSkeleton.tsx), [SuperadminPlatformConfigurationReleaseNotesSectionErrorBoundary.tsx](components/SuperadminPlatformConfigurationReleaseNotesSectionErrorBoundary.tsx), [not-found.tsx](not-found.tsx), and [superadmin_platform_configuration_release_notes_route_error.types.ts](types/superadmin_platform_configuration_release_notes_route_error.types.ts); upgraded `error.tsx` telemetry with sanitized metadata (`{ name, digest }`), `loading.tsx`, and `page.tsx` static metadata + Suspense boundary.
- Eliminated `orange-500`, `emerald-500`, dark-mode gradients, hex color literals, raw palette scales, and inline IIFEs across [SuperadminPlatformConfigurationReleaseNotesMain.tsx](components/SuperadminPlatformConfigurationReleaseNotesMain.tsx), [SuperadminPlatformConfigurationReleaseNotesPanel.tsx](components/features_management_release_notes_panel/SuperadminPlatformConfigurationReleaseNotesPanel.tsx), and [SuperadminPlatformConfigurationReleaseNotesFormatters.ts](utils/SuperadminPlatformConfigurationReleaseNotesFormatters.ts); added comprehensive behavioral tests in [SuperadminPlatformConfigurationReleaseNotesMain.test.tsx](tests/components/SuperadminPlatformConfigurationReleaseNotesMain.test.tsx) and `375x812` mobile viewport E2E coverage.

### Backend Parity Note (Unit 23 Audit — 2026-12-23)

- **1:1 BE Owner:** `backend/src/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes` (`PlatformConfigurationReleaseNotesModule`, mounted in `SuperadminPlatformConfigurationModule`, zero `exports:`).
- **Live Endpoints Verified Against Contract:**
  - `GET /api/v1/superadmin/release-notes` (`?format=rag` supported, Rule 117): returns `{ flags, notes }` matching `SuperadminPlatformConfigurationFeaturesListDataSchema`. `flags` is strictly a read-only projection on `platform_feature_flags` (owned by Unit 21 — zero sibling writes).
  - `POST /api/v1/superadmin/release-notes` (`201`, `@Idempotent()`): creates draft/published release note, enforces partial unique active version index (`UQ_plat_rel_notes_ver_active` → `409`).
  - `PATCH /api/v1/superadmin/release-notes/:id` (`200`, `@Idempotent()`): `FOR UPDATE` transactional update with version uniqueness check (`409`) and missing/deleted guard (`404`).
  - `DELETE /api/v1/superadmin/release-notes/:id` (`200`, `@Idempotent()`): soft-deletes note and returns `data: null` matching `SuperadminPlatformConfigurationFeaturesDeleteDataSchema`.
- **FE Locale Parity Fix (Unit 23):** Fixed active placeholder/stale `module.name`, `page.title`, and `page.description` values in `locales/platform_configuration_release_notes_en.json` (`"Module Purpose"` → `"Release Notes"`) and `locales/platform_configuration_release_notes_hi.json` (`"फ़ीचर प्रबंधन"` → `"रिलीज़ नोट्स"`).
- **Schema Reuse:** Zero new DDL; reuses applied `MASTER_DB` migration `1766477920000` (`platform_release_notes`). Outbox events: `SUPERADMIN.RELEASE_NOTE.{CREATED,UPDATED,DELETED}`.
