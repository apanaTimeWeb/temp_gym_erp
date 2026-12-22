---
feature: "communication_notifications_center"
owner_role: "admin"
module_version: 25
api_contract_source: "web-zip-extraction"
last_verified_date: "2026-12-21"
last_verified_commit: "NOT_AVAILABLE_NO_GIT_METADATA"
documentation_status: "current"
portability_score: "NOT_VERIFIED"
---

# Notifications Center — Canonical Feature Contract


> **Canonical-only frontend routing:** this module supports only its canonical route(s) in the role map. Retired frontend path aliases, catch-all dispatchers, duplicate route trees, and compatibility redirects are removed. Former frontend paths do not redirect. Domain-root `page.tsx` retains only the architecture-required redirect to its default canonical leaf. Backend API URL literals and verified request/response contracts are unchanged.


> Admin v47 clean-break source-level re-audit (2026-10-29): canonical-only routing, route-to-leaf mapping, TypeScript-family syntax, local import resolution, module boundaries, source-level safety patterns, mutation idempotency headers, form validation mapping, and available mock/test paths were statically rechecked. This is not an integrated host typecheck, production build, executed unit test, authenticated browser test, or proof of backend contract compliance. Remaining route/API/runtime exceptions are enumerated in the current audit_evidence/ directory.

### RBG 8 — Notification Context & Mock Data Integrity (2026-11-01)

- **Verified provider contract:** `frontend_admin/layout.tsx` mounts the singleton `admin_navigation/components/AdminNavigationLayoutWebSocketProvider.tsx`. The Notifications page hook now imports `useAdminNavigationLayoutWebSocketEvent` from this exact host-owned provider; its previous feature-local cloned provider owns a different React context and must not be used to subscribe the route. Standalone test harness mounts the same host provider without opening a socket when no URL is supplied.
- **Remaining ownership cleanup:** `components/AdminCommunicationNotificationsCenterWebSocketProvider.tsx` remains in source for non-destructive compatibility and is not used by the Notifications page. Before removing or migrating legacy imports, verify every consumer and the actual host infrastructure contract. Do not connect a second socket.
- **Mock isolation:** mark-read and mark-all write cloned module-owned state rather than mutating arrays in place. `resetAdminNotificationsMockState` restores immutable seed fixtures and is used by the new regression test.
- **UI:** mark-all is disabled during an in-flight mutation to prevent duplicate intent triggers; existing action and feedback remain intact.
- **Validation:** a malformed `success:true` envelope without defined `data` is rejected; a nullable `mark-all` response remains per the existing declared API DTO until host contract verification.
- **Verification limit:** React/Vitest/MSW tests are authored but not executed without dependencies. Authenticated host socket connection/reconnect and backend authorization remain `DEFERRED_TO_HOST_RUNTIME` / `OUTSIDE_SUPPLIED_SCOPE`.

## 1. Scope and Non-Scope

The Admin Notifications module presents administrative notifications and their read-state workflows in a dedicated feature boundary. Users can review notifications, open the notification panel, mark a notification as read, mark all notifications as read, and navigate to the module route for the full list. The module owns the client presentation and notification API contract while relying on approved application-level realtime infrastructure where required. It does not redefine the application's WebSocket transport or session infrastructure.

**Owned artifacts:** local route entry, UI components, hooks, API clients, schemas/types, module state, mocks, tests and EN/HI locales listed in this document.

**Non-scope:** global application wiring, host `globals.css` token mapping, root Next.js rewrites, backend authorization/tenant isolation, and backend data migrations. These cannot be changed or proved from this role ZIP.

## 2. Screen Inventory

| Route / source route | Entry | Main view / evidence |
|---|---|---|
| `/frontend_admin/admin_communication/communication_notifications_center` | `page.tsx` | canonical route from leaf URL config; main view `admin_communication/communication_notifications_center/components/main_view/AdminCommunicationNotificationsCenterMain.tsx` |

**Page lifecycle entries:** `page.tsx` present; `loading.tsx` present; `error.tsx` present; `not-found.tsx` present.

## 3. Navigation Contract

- **Canonical leaf:** `frontend_admin/admin_communication/communication_notifications_center/`
- **URL config:** `config/admin_communication_notifications_center.url_config.ts` (exports strictly `ADMIN_NOTIFICATIONS_ROUTES` and `ADMIN_NOTIFICATIONS_API`)
- **Canonical route from config:** `/frontend_admin/admin_communication/communication_notifications_center`
- **Main view imported by page.tsx:** `admin_communication/communication_notifications_center/components/main_view/AdminCommunicationNotificationsCenterMain.tsx`.
- **URL literals in config:** `/frontend_admin/admin_communication/communication_notifications_center`, `/frontend_admin/admin_dashboard/dashboard_overview`, `/admin/notifications`, `/admin/notifications/read-all`

## 4. API Contract

**API client files:**
- `api/admin_communication_notifications_center_api.ts`
- `utils/AdminCommunicationNotificationsCenterApiResponse.ts` — leaf-local ApiResponse envelope validation and HTTP 400 field-error mapping.

**Exported API operations detected:**
- `fetchNotifications`
- `markNotificationAsRead`
- `markAllNotificationsAsRead`

**Endpoint literals in the feature URL config:**
- `/admin/notifications`
- `/admin/notifications/read-all`

**Request/response authority:** use the API client, Zod schemas, TypeScript DTOs and local MSW handlers together. The host API transport implementation is absent; no response envelope, Blob handling, or auth behavior beyond local source evidence is certified here.

## 5. Query Key Registry

**Query key files:**
- `constants/AdminCommunicationNotificationsCenterQueryKeys.ts`

**Named keys/properties detected:**
- `ADMIN_NOTIFICATIONS_QUERY_KEYS`
- `all`
- `lists`
- `list`
- `details`
- `detail`
- `key`
- `scopedKey`
- `AdminNotificationsQueryTenantScope`

## 6. Mutation Inventory

**Mutation hooks:**
- `hooks/useAdminCommunicationNotificationsCenterMutations.ts`

**Mutation operations detected in hook identifiers:**
- `useAdminNotificationsMutations`
- `markAsReadMutation`
- `markAllAsReadMutation`

**Safety note:** state-changing API calls must use the host-approved `Idempotency-Key: UUIDv4` behavior; static presence alone does not prove runtime uniqueness or retry correctness.

## 7. Permissions and Role Rules

- **Role container:** `frontend_admin/` → Admin role surface.
- **Frontend permission & tenant-scope evidence:** `hooks/useAdminCommunicationNotificationsCenterPage.ts` and `hooks/useAdminCommunicationNotificationsCenterMutations.ts` consume `@/lib/usePermissions` (`user?.tenantId`, `user?.id`) to scope TanStack Query keys and cache invalidation; backend authorization remains the security boundary.
- **Destructive/financial UI:** must remain behind the module’s documented confirmation/permission flow; backend authorization is not evaluated in this role-only audit.
- **Sensitive data:** list/detail masking behavior must remain feature-owned; no role-independent global business masking layer is introduced.

Role and tenant authorization must be enforced by the backend; frontend visibility is not a security boundary. Do not broaden privileges when repairing UI controls.

## 8. State Ownership

**Local state and data-flow hooks:**
- `hooks/useAdminCommunicationNotificationsCenterMutations.ts`
- `hooks/useAdminCommunicationNotificationsCenterPage.ts`

**Persistent module store files:**
- No module-owned Zustand store was detected.

Server data should remain in the approved TanStack Query layer; transient UI-only state belongs in the feature-local Zustand store or component state according to existing source ownership. Do not persist business entities or sensitive data in `localStorage`.

## 9. Offline and Reconnect Behavior

- No feature-local OfflineBanner/OfflineBlocker or browser online/offline listener was detected. Offline data retention and mutation prevention are NOT_VERIFIED in this leaf.

Do not report offline support as implemented unless the relevant banner/blocker or explicit network recovery logic is present in source and covered by tests.

## 10. Security and PII Rules

- Keep credentials, tokens and sensitive profile values out of browser storage, logs, toast text and mock persistence.
- Validate untrusted request/response data at documented Zod boundaries; do not invent schema constraints absent from source/API evidence.
- Escape/render backend-provided text as text; do not add `dangerouslySetInnerHTML`.
- Use URL-safety helpers for user-controlled download/navigation URLs when those flows exist.
- Do not treat client-side permission checks as backend authorization or tenant isolation.

**Feature-local schemas:**
- `schemas/AdminCommunicationNotificationsCenterSchemas.ts`

## 11. Accessibility Requirements

Static source inventory for this leaf: **10** `aria-*` attributes, **0** visible `<label>` elements and **1** status/alert roles were detected. A source count does not prove WCAG conformance.

- Every control must have an accessible name; error text should be programmatically associated with invalid fields.
- Keyboard focus must remain visible, dialog focus must be managed, Escape should close dismissible overlays, and sorting controls must be actual buttons or links with accessible sort state.
- Preserve semantic table headers and meaningful empty/loading/error announcements.
- Respect reduced-motion preferences for non-essential motion and verify contrast using the canonical host theme tokens.

## 12. Background Tasks

- `hooks/useAdminCommunicationNotificationsCenterPage.ts`

Any asynchronous subscription, timer, or animation frame must have lifecycle cleanup. No background scheduler should be added without a documented feature requirement.

## 13. Feature Flags

- No named feature flag or feature-enabled switch was detected in the current leaf source.

Do not introduce a new feature flag or treat environment variables as a permission control without an approved product contract.

## 14. Cache Invalidation

**Invalidation calls detected in hooks:**
- `ADMIN_NOTIFICATIONS_QUERY_KEYS.key('list') `
- `ADMIN_NOTIFICATIONS_QUERY_KEYS.key() `

**Query key files:** `constants/AdminCommunicationNotificationsCenterQueryKeys.ts`.

Mutations should invalidate only the query families affected by their real API changes. Avoid broad unrelated invalidation and avoid optimistic state changes without rollback handling.

## 15. Migration and Rollback

No database migration or backend schema migration is owned in this frontend leaf. Route changes must preserve the current URL config and be recorded in the role route-preservation matrix. Rollback for frontend-only changes is the versioned source patch plus restoration of the prior module route entry; host rewrites must be rolled back separately in the host repository because they are not included here.

## 16. Test Coverage Map

Co-located test sources verified in this leaf:
- `tests/components/client/AdminCommunicationNotificationsCenterClient.test.tsx`
- `tests/components/list/AdminCommunicationNotificationsCenterList.test.tsx`
- `tests/hooks/useAdminCommunicationNotificationsCenterHeader.test.ts`
- `tests/hooks/useAdminCommunicationNotificationsCenterMutations.test.tsx`
- `tests/hooks/useAdminCommunicationNotificationsCenterPage.test.tsx`
- `tests/scenarios/AdminCommunicationNotificationsCenterScenarios.test.ts`
- `tests/utils/AdminCommunicationNotificationsCenterApiResponse.test.ts`
- `tests/utils/AdminCommunicationNotificationsCenterFormatters.test.ts`

Test execution requires the host package manifest, installed test runner/dependencies, and authenticated runtime. Integrated execution is `DEFERRED_TO_HOST_RUNTIME` for this isolated role ZIP.

## 17. Architecture Exceptions

- No `architecture-exception:` source annotation was detected in this leaf.

Any exception must include rule ID, reason, affected files, risk, compensating control, review/expiry date and approver where required. The absence of an annotation does not establish that no undocumented deviation exists.

## 18. Known Contract Gaps

- `No feature-specific contract blocker was confirmed for this leaf in the supplied source review; host API envelope and auth/RBAC behavior still require host verification.`

Additional host limits applying to all modules: host `package.json`, `tsconfig`, Next.js rewrite config, `globals.css`, API transport, live service and authenticated browser state are absent. Relevant items remain `DEFERRED_TO_HOST_RUNTIME`, `OUTSIDE_SUPPLIED_SCOPE`, or `BLOCKED_BY_SUPPLIED_CONTRACT` rather than PASS.

## 19. Rule Compliance Checklist

| # | Verification item | Status | Evidence / limitation |
|---:|---|---|---|
| 01 | Autonomous feature leaf has a page entry | `PASS` | page.tsx |
| 02 | Feature-local documentation trio exists | `PASS` | `admin_communication_notifications_center_features.md`, `admin_communication_notifications_center_forbidden.md`, `admin_communication_notifications_center_theme_contract.md` present in this leaf; physical existence only, content compliance not implied |
| 03 | Central URL config exists | `PASS` | config directory inventory |
| 04 | API service is feature-local | `PASS` | api directory inventory |
| 05 | Zod schema exists | `PASS` | schemas directory inventory |
| 06 | Type contracts exist | `PASS` | types directory inventory |
| 07 | Module state is feature-local | `NOT_VERIFIED` | state directory inventory |
| 08 | Feature-local mock handlers exist | `PASS` | mocks directory inventory |
| 09 | Feature-local fixture files exist | `PASS` | mocks directory inventory |
| 10 | Co-located test suite exists | `PASS` | tests directory inventory |
| 11 | EN locale exists | `PASS` | locale file inventory |
| 12 | HI locale exists | `PASS` | locale file inventory |
| 13 | Page loading state exists | `PASS` | loading.tsx |
| 14 | Page error boundary exists | `PASS` | error.tsx |
| 15 | Page not-found boundary exists | `PASS` | not-found.tsx |
| 16 | Accessible attributes are present in UI source | `PASS` | 10 aria attributes; 0 labels |
| 17 | Loading/error status announcements are present | `PASS` | 1 status/alert roles |
| 18 | Mutation idempotency behavior | `NOT_VERIFIED` | source scan cannot prove UUID format or retry semantics |
| 19 | API envelopes match host runtime | `DEFERRED_TO_HOST_RUNTIME` | host @/lib/api implementation absent |
| 20 | TypeScript semantic typecheck | `DEFERRED_TO_HOST_RUNTIME` | host tsconfig/package manifest absent |
| 21 | ESLint and dependency-boundary rules | `DEFERRED_TO_HOST_RUNTIME` | host lint config and dependency graph absent |
| 22 | Unit/component tests execute | `DEFERRED_TO_HOST_RUNTIME` | host package scripts and test dependencies absent |
| 23 | Playwright browser E2E executes | `DEFERRED_TO_HOST_RUNTIME` | host app/authenticated runtime absent |
| 24 | Keyboard interaction verified in browser | `DEFERRED_TO_HOST_RUNTIME` | source and unit tests exist; live browser unavailable |
| 25 | 320px layout verified in browser | `DEFERRED_TO_HOST_RUNTIME` | no browser runtime in isolated archive |
| 26 | 375px layout verified in browser | `DEFERRED_TO_HOST_RUNTIME` | no browser runtime in isolated archive |
| 27 | 768px layout verified in browser | `DEFERRED_TO_HOST_RUNTIME` | no browser runtime in isolated archive |
| 28 | 1024px layout verified in browser | `DEFERRED_TO_HOST_RUNTIME` | no browser runtime in isolated archive |
| 29 | 1440px layout verified in browser | `DEFERRED_TO_HOST_RUNTIME` | no browser runtime in isolated archive |
| 30 | Host auth/RBAC enforcement verified | `OUTSIDE_SUPPLIED_SCOPE` | backend and host auth source absent |
| 31 | Tenant isolation verified end-to-end | `OUTSIDE_SUPPLIED_SCOPE` | backend and host auth source absent |
| 32 | Theme token mapping in globals.css verified | `OUTSIDE_SUPPLIED_SCOPE` | canonical host globals.css not included |
| 33 | Reduced-motion behavior browser-tested | `DEFERRED_TO_HOST_RUNTIME` | browser media emulation not available |
| 34 | Screen-reader semantics tested | `DEFERRED_TO_HOST_RUNTIME` | assistive-technology runtime unavailable |
| 35 | Host-stub declarations exist for isolated compilation | `PASS` | contracts/host-stubs.d.ts; must be excluded from host compilation |
| 36 | Standalone MSW test bootstrap exists | `PASS` | tests/harness/bootstrap.ts |
| 37 | Canonical mock scenario registry exists | `PASS` | mocks/scenarios inventory |
| 38 | Mock timeout/unauthorized scenario source is present | `PASS` | Scenario helper source exists; runtime execution remains deferred. |

## 20. Standalone Run, Mock & Test Harness

**Primary route:** the source route listed in Section 2. **Module path:** `frontend_admin/admin_communication/communication_notifications_center/`.

**Tests:** in a complete host checkout, run the repository's approved test command scoped to this leaf, for example `npm run test -- frontend_admin/admin_communication/communication_notifications_center/tests`. This archive has no root `package.json` or test-runner config, so the command cannot be run here and is not represented as passing.

**Mocks:** fixtures and handlers listed below provide the current source-owned mock boundary:
- `mocks/fixtures/AdminCommunicationNotificationsCenterMockFixtures.ts`
- `mocks/fixtures/AdminCommunicationNotificationsCenterMockState.ts`
- `mocks/handlers/AdminCommunicationNotificationsCenterMockHandlers.ts`
- `mocks/scenarios/admin_communication_notifications_center.scenarios.ts`

**Scenario support source:**
- `mocks/scenarios/admin_communication_notifications_center.scenarios.ts`

Active scenarios use the feature-owned handler arrays. The scenario helper can inject `SERVER_500`, a 15-second `TIMEOUT`, or `UNAUTHORIZED` failure envelopes against a caller-supplied verified route. `EMPTY` requires a caller-supplied response payload that matches the endpoint's real schema; the helper never guesses this shape. Contract-blocked modules retain their blocked disposition rather than creating fake endpoints. Scenario test sources are present, but test execution is `DEFERRED_TO_HOST_RUNTIME` because host dependencies and scripts are absent. Test credentials are not embedded in this ZIP; use host-approved non-production test identities only.

## 21. Module Portability & Host Integration Guide

1. **Copy the leaf** `frontend_admin/admin_communication/communication_notifications_center/` without sibling business modules.
3. **Provide verified host infrastructure** for `@/lib/api`, logging, auth/session, socket clients, global zero-business UI primitives, theme tokens and localization. Only use dependencies actually imported by this leaf.
4. **Run validation** using host `tsc --noEmit`, lint, module unit tests/MSW, production build and Playwright E2E. None of these host-dependent commands is claimed to pass from this isolated archive.

### Approved External Dependencies

**Host/application infrastructure imports found in this leaf:**
- `@/app/frontend_admin/admin_navigation/components/AdminNavigationLayoutErrorFallback`
- `@/app/frontend_admin/admin_navigation/components/AdminNavigationLayoutTableSkeleton`
- `@/app/frontend_admin/admin_navigation/components/AdminNavigationLayoutWebSocketProvider`
- `@/app/frontend_admin/admin_navigation/components/feedback/AdminNavigationLayoutBackendMessage`
- `@/app/frontend_admin/admin_navigation/components/feedback/AdminNavigationLayoutToastService`
- `@/app/frontend_admin/admin_navigation/components/shell/AdminNavigationLayoutNotFound`
- `@/app/frontend_admin/admin_navigation/utils/AdminNavigationLayoutIdempotencyIntentStore`
- `@/lib/api`

**Potential business-module imports outside this leaf:**
- No cross-feature business import specifiers were detected by the literal import scan; this does not replace host ESLint boundary execution.

`contracts/host-stubs.d.ts`, `tests/harness/bootstrap.ts`, a provider harness, and a module-owned scenario registry are included where an API contract exists. The host stub is an isolated-zip fallback and MUST be excluded from the full host TypeScript compilation so it cannot shadow or merge with real host contracts. Host runtime and strict semantic compilation remain unverified.

## 22. Deliverables & Version History

| Version | Date | Revision | Evidence / status |
|---|---|---|---|
| v34-audit | 2026-10-27 | Replaced unresolved documentation template expressions with source-derived import inventories; completed deeper static rule and repair evidence review. | Source-level review only; portability score **NOT_VERIFIED** until host compile/test/browser checks and all eight portability gates pass. |

**Portability score:** `NOT_VERIFIED` (not 8/8). The eight gates—ZIP self-sufficiency, zero cross-module imports, complete mutable mock scenarios, standalone harness, token integrity, all three async states, mutation safety, and responsive viewport coverage—must each be independently evidenced before an 8/8 claim is valid.


### RBG 9 accessibility evidence (source-repaired)
The list conveys per-item read state/action to assistive technology. The list interaction preserves only unread→read mutations; the client announces an unread count in a polite, atomic status region and indicates mark-all pending state. The header returns keyboard focus to the toggle on Escape/Close and exposes an at-least-44px popover navigation link. RTL accessibility tests are authored; host browser/screen-reader behavior remains `DEFERRED_TO_HOST_RUNTIME`.


## RBG37 — URL path-segment safety (source-backed repair)
The existing ADMIN_NOTIFICATIONS_MARK_READ_URL dynamic URL builder refuses empty, whitespace-only, `.` or `..` identifiers before inserting a dynamic path segment. Other identifiers remain `encodeURIComponent` encoded. The endpoint shape is unchanged. Feature-local regression coverage checks the existing ordinary URL, encoded delimiters, and fail-closed reserved identifiers. External backend authorization and live API reachability remain `DEFERRED_TO_HOST_RUNTIME`; this does not close ISSUE-182 or ISSUE-229/230.

### RBG 59 — User-visible request error handling

All in-scope mutation failure toasts use bilingual generic retry guidance; backend exception messages are not exposed to users. Success paths, retries, idempotency keys and APIs are unchanged.

## Unit 11 Source Audit & Repair (2026-12-21, v25)
- **Business source file count (Rule 11c):** **39** counted `.ts`/`.tsx` files after fixes (**36** pre-edit + **3** new: `SafeError.ts`, `SectionErrorBoundary.tsx`, `ToastViewport.tsx`; excluding `page/loading/error/not-found`, `config/`, `contracts/`, `locales/`, `mocks/`, `tests/`). Single cohesive workflow (**Notifications Center & Live Header Popover**); count is elevated by copied shell helpers/types.
- **Confirmed source defects fixed:**
  - Added module-local `AdminCommunicationNotificationsCenterToastViewport.tsx` (`z-50`, exhaustive `AdminToastType` styling, 44x44px dismiss, auto-dismiss 4s) and `AdminCommunicationNotificationsCenterSectionErrorBoundary.tsx` isolating the notifications client view.
  - Added `AdminCommunicationNotificationsCenterSafeError.ts` for safe plain-text 4xx domain message passthrough with raw `Error`/5xx/SQL masking across client load errors and both mutations.
  - Replaced unconditional `placeholderData: (prev) => prev` in `useAdminCommunicationNotificationsCenterPage.ts` with `isSameNotificationsTenantScope` (matching `scopedKey` segments `queryKey[2]`/`queryKey[3]`).
  - Added `<main>` + visible semantic `<h1>` in `Main.tsx`, `role="alert"` + safe error detail in `Client.tsx`, `h3` -> `h2` in `Header.tsx` & `NotFound.tsx`.
  - Fixed `loading.tsx`: added `role="status" aria-live="polite" aria-busy="true"` and localized `sr-only` loading label.
  - Replaced `admin_layout.*` keys in `NotFound.tsx`, `ErrorFallback.tsx`, and `TableSkeleton.tsx` with unique single-segment `admin_communication_notifications_center.*` EN/HI keys.
  - Aligned `contracts/host-stubs.d.ts` 1:1 with `src/lib/api.ts` and `src/lib/display_value.ts`; updated `scenarios.ts` + `Scenarios.test.ts` to enforce UUIDv4 `requestId` and `error` field.
  - Cleaned stale `AdminNavigationLayoutBackendMessage` JSDoc reference in `useAdminCommunicationNotificationsCenterMutations.ts`.
- **Remaining honest `⚠️` / host-boundary gaps:**
  - `useAdminCommunicationNotificationsCenterPage.ts:11` intentionally imports `useAdminNavigationLayoutWebSocketEvent` from `admin_navigation` so the singleton socket serves live `NOTIFICATION_RECEIVED` events across the shell.
  - Legacy `components/AdminCommunicationNotificationsCenterWebSocketProvider.tsx` remains unused on disk (imports `AdminNavigationLayoutWebSocketContext`) for non-destructive compatibility.
  - Unused `AdminCommunicationNotificationsCenterBackendMessage.ts` has 0 callers.
  - `Header.tsx` renders the popover inline inside a `relative` container (`z-40`); browser overflow/clipping check in compact layouts pending.
  - Backend RBAC/401/403 enforcement, server idempotency deduplication, live WebSocket reconnect, and browser/Playwright runtime checks remain `⚠️`.
