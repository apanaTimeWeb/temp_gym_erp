---
schema_version: "2.11"
role: trainer
domain: trainer_account
submodule: account_notifications
mode: B_AUDIT_REPAIR
baseline: frontend-trainer-v19.zip
status: ENTERPRISE_FRONTEND_AUDITED_AND_VERIFIED
source: frontend-trainer-v8-PARTIAL-rbg30.zip
---

# Trainer Account Notifications — Autonomous Feature Contract

## 1. Purpose
Notifications list and read state. Preserves existing implementation from `trainer_notifications/`.

## 2. Owners and Scope
Owner: `src/app/frontend_trainer/trainer_account/account_notifications/`. No child feature-submodule. Route entries and code live inside this leaf.

## 3. User Stories
- As an authenticated trainer, open the canonical Notifications route and review the paginated notification list; the list exposes its loading, empty, and not-found states rather than a blank surface.
- Mark one notification as read or mark all notifications as read; pending and failure feedback remain visible, and the owning mutation hook performs the corresponding query reconciliation.
- Where the leaf's socket provider/event hook is active, receive notification events through that module-owned subscription; socket availability and delivery remain host-runtime concerns, not an authorization source.

## 4. Routes and Navigation
Canonical UI route: `/frontend_trainer/trainer_account/account_notifications`. This leaf owns the route entry and is listed in `CANONICAL_ROUTE_MANIFEST.json`. No removed legacy `/trainer/...` UI route or compatibility adapter is shipped or claimed by this role archive. Host menus, bookmarks, and authentication callbacks must target the canonical route; any inbound redirect is a separate host-owned decision and is not asserted here. Backend `/trainer/...` API endpoints are independent contracts and remain unchanged.

## 5. Entities and Aggregate
Only source-declared entity/DTO schemas from `schemas/TrainerAccountNotificationsNotificationsApiSchema.ts, schemas/TrainerAccountNotificationsNotificationsSchemas.ts` are authoritative.

## 6. Permissions and Tenant Boundary
Host `TrainerInfrastructureRoleGuard` and backend authorization remain in force. Tenant authority requires host/API confirmation; never fabricate role grants.

## 7. API Contracts
API file evidence: api/TrainerAccountNotificationsNotificationsApi.ts. Owning URL config: `config/trainer_account_notifications.url_config.ts` exporting only `TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES` and `TRAINER_ACCOUNT_NOTIFICATIONS_API` (unused `PREFERENCES` removed; dynamic IDs encoded via `encodeURIComponent`). Never create guessed endpoints.

## 8. Types and Response Shapes
TypeScript entity contracts retained from legacy code under `types/`; runtime Zod sources retained under `schemas/` where present.

## 9. Data Queries and Cache
TanStack Query v5 owns server state; client-only UI state remains module-local. Required UI helpers were copied into this leaf; no direct role-wide infrastructure or sibling business imports remain in the canonical leaf.

## 10. URL and Filter State
Canonical route: `/frontend_trainer/trainer_account/account_notifications`. Query parameters are limited to those defined in this leaf’s URL config and documented above; host navigation should link to this canonical route. Host redirects are outside the supplied role archive and are not implied by this feature contract.

## 11. UI Composition
Real component sources: `TrainerAccountNotificationsNotificationsMain.tsx`, `TrainerAccountNotificationsNotificationsContent.tsx`, `TrainerAccountNotificationsCategorySummary.tsx`, `TrainerAccountNotificationsToolbar.tsx`, `TrainerAccountNotificationsNotificationsList.tsx`, `TrainerAccountNotificationsNotificationsEmptyState.tsx`, `TrainerAccountNotificationsNotificationsLoadingSkeleton.tsx`, `TrainerAccountNotificationsNotificationsNotFoundView.tsx`. All `.tsx` files remain `<= 300` lines and use pure semantic `@theme inline` tokens.

## 12. Forms and Validation
Preserve existing RHF/Zod workflows where found; backend 400 mapping requires verified host API behavior. No feature removal.

## 13. Actions and Mutations
Actions from source API/hooks remain; mutation idempotency expected and must be verified with host transport in integration.

## 14. Loading Empty Error and Not Found
Leaf `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx` exist. Category summary and feed panels are wrapped in `TrainerAccountNotificationsSectionErrorBoundary` with localized Retry fallbacks. `TrainerInfrastructureUserSafeError` only surfaces verified `TrainerNotificationsDomainError` messages (never raw JS/network `error.message`). `TrainerNotificationsList` validates `actionUrl` via `isSafeInternalActionUrl()`, renders nullable text via `displayValue()`, uses semantic `<ul role="list">` / `<li>`, and virtualizes lists >50 items with `@tanstack/react-virtual`.

## 15. Accessibility and Responsive
Semantic Tailwind tokens, keyboard/focus rules, `>=44px` touch targets, `motion-safe:` + `motion-reduce:` spinner fallbacks, and WCAG 2.2 AA rules applied. Full assistive/live browser viewport verification remains `DEFERRED_TO_HOST_RUNTIME`.

## 16. Localization and Formatting
EN/HI locale resources (`trainer_account_notifications_en.json`, `trainer_account_notifications_hi.json`) maintain 100% key and placeholder parity, including `errors.network`, `errors.timeout`, `errors.unexpected`, `TEXT_ACTION_LOADING`, `TEXT_SECTION_ERROR_TITLE`, and `TEXT_SECTION_ERROR_DESCRIPTION`. Host `src/i18n/messages*.ts` references this leaf. Note: active namespace remains `TRAINER_NOTIFICATIONS` (plus `TRAINER_INFRASTRUCTURE`/`TRAINER_SHELL` copies) for host compatibility.

## 17. Security Privacy and Logging
No business data in `localStorage`. Untrusted `actionUrl` values are blocked by `isSafeInternalActionUrl()`. `useTrainerNotificationsLogic` and `useTrainerNotificationsMutations` consume `usePermissions()` (backed by async `getVerifiedSessionUser()`); query keys always emit `[namespace, tenantId, branchId, userId, 'list', { filter, type, search }]` on reads and invalidate `[namespace, tenantId, branchId, userId, 'list']` on mutations. Host `QueryProvider.tsx` clears cache on `subscribeSessionInvalidated()`.

## 18. Tests and Regressions
Tests in leaf (14 files): `TrainerAccountNotificationsNotificationsMockData.test.ts`, `TrainerAccountNotificationsNotificationsMainBehavior.test.tsx`, `TrainerAccountNotificationsNotificationsRouteStates.test.tsx`, `TrainerAccountNotificationsNotificationsConstants.test.ts`, `TrainerAccountNotificationsNotificationsApiBehavior.test.ts`, `useTrainerAccountNotificationsNotificationsMutations.test.ts`, `useTrainerAccountNotificationsNotificationsLogic.test.ts`, `TrainerAccountNotificationsDateFormatters.test.ts`, `TrainerAccountNotificationsMswBehavior.test.tsx` (includes Hindi rendering check), `TrainerAccountNotificationsRouteStructure.test.ts`, `TrainerAccountNotificationsTrainerInfrastructureApiResponseSchema.test.ts`, `TrainerAccountNotificationsUrlContract.test.ts`, `TrainerAccountAccountNotificationsScenarioRegistry.test.ts`, and `TrainerAccountNotificationsSecurityAndSafety.test.tsx`. Playwright spec exists at `playwright_E2E/frontend_trainer_e2e/trainer_account/account_notifications/account_notifications.spec.ts` (browser execution `DEFERRED_TO_HOST_RUNTIME`).

## 19. Dependency Manifest and Boundary
No sibling-leaf or role-wide infrastructure imports are present in this canonical leaf per v11 static dependency scan. Host API, authorization, locale aggregation and runtime integration still require verification.

### Post-v10 isolated primitive ownership (source-verified)
This submodule owns its copied generic UI/hooks/types dependencies under its local `components/`, `hooks/`, `api/`, `schemas/`, `state/`, `types/` and `utils/` folders. These are WET-local copies of the formerly role-wide `trainer_infrastructure` helpers. Other business leaves are not imported. Where local confirmation or realtime hooks are consumed, a route-local `layout.tsx` provides matching contexts; the role shell retains shared contexts for canonical role navigation; no legacy UI route adapter is claimed. This is a source-verified dependency claim, NOT a standalone TypeScript or browser-runtime pass. Backend business operations and URL config are retained from v10. Host package/API/auth/tenant integration remains not verified.

## 20. Standalone Run and Mock Harness

Canonical module-owned scenario registry: `mocks/scenarios/trainer_account_account_notifications.scenarios.ts`. It exposes `ACTIVE_RECORDS`, `EMPTY_DATA`, `SERVER_500_ERROR`, `NETWORK_TIMEOUT` (15,000 ms), `UNAUTHORIZED_401`, and `FORBIDDEN_403`; the harness bootstrap re-exports its typed factory. Apply one handler to the module's existing MSW server using the leaf's existing GET URL and a schema-shaped fixture. Runtime execution remains `DEFERRED_TO_HOST_RUNTIME` because this source package intentionally excludes the host dependency manifest and installed runner.

`tests/harness/bootstrap.ts` and `contracts/host-stubs.d.ts` exist. Standalone compilation is NOT VERIFIED until installing an isolated npm harness and running tests.

## 21. Portability Guide
Copy only this leaf into a compatible Next.js App Router host; map @/* to src/*; wire approved API, auth, i18n, MSW and logger adapters. Run `npm ci`, `tsc --noEmit`, `vitest run`, Playwright and `npm run build`.

## 22. Verification and Definition of Done
### Section 22 — Deliverables, Version History & Portability Score (RBG 1–3)

- v15 baseline: original trainer role ZIP, preserved without modification.
- v16 repair candidate: source corrections tracked in `RBG_1_3_CHANGE_LOG.json`; host execution is **NOT_VERIFIED**.
- ZIP portability scoring requires **8/8 actual evidence**: (1) source ZIP sufficiency, (2) zero sibling business imports, (3) five MSW scenarios, (4) executable standalone harness, (5) global semantic tokens, (6) URL contract and typed responses, (7) co-located behavioral tests, and (8) documentation parity.
- Current score: **NOT_VERIFIED/8** until isolated test execution, mock scenarios and contract verification are observed. No false 8/8 claim.
- Release gate: P0 envelope contract, P1 a11y/localization, all feature state journeys and tests MUST be re-audited before complete status.

RBG 46–48 source migration staged. Static syntax/import/sibling checks run separately and linked in delivery manifest. Full host typecheck, tests, auth and WCAG remain NOT_VERIFIED.

### V12 localization ownership verification
Both English and Hindi leaf resources include verbatim `TRAINER_INFRASTRUCTURE` and `TRAINER_SHELL` namespaces from the supplied role locale source. This supports standalone translation resolution; host `next-intl` locale aggregation is still NOT_VERIFIED.

### v15 — Deterministic mutation mock replay

The module-owned MSW mutation handlers replay successful responses scoped by HTTP method, URL and supplied `Idempotency-Key`. Parallel requests with the same key share one in-flight result; failed responses can be retried; requests without a key retain the original mock behavior. The implementation is self-contained in `mocks/utils/TrainerAccountNotificationsIdempotentMockResponse.ts`, with an exported reset function for isolated tests. Backend API URL contracts and response shapes are unchanged. This is offline mock behavior only, not a claim about backend idempotency enforcement.

## Known Contract & Host Gaps (Verified 2026-12-29)
- Backend source IS present and wired 1:1 at `backend/src/backend-trainer/trainer-modules/trainer-account/account-notifications/` (`GET /api/v1/trainer/notifications`, `PATCH /api/v1/trainer/trainer_notifications/read-all`, `PATCH /api/v1/trainer/trainer_notifications/:id/read`).
- `TENANT_DB.notifications` has no `type` column (`CONTRACT_MISSING` in backend); backend defaults `type: 'SYSTEM'` and returns empty `{ notifications: [], total: 0 }` when filtered by `MEMBER|WORKOUT|ATTENDANCE`.
- Fixed 2026-12-29: REST endpoints now carry `/api/v1` matching `backend/src/main.ts` and `frontend/next.config.ts` rewrites; `filter`/`type`/`search` now propagate server-side and into TanStack Query keys; `hasActiveFilters` preserves filtered empty recovery on 0 server matches; `usePermissions()` replaces legacy `getUser()`; `@/lib/toast` replaces direct `sonner`; MSW `totalPages` matches BE `buildPaginationMeta()` (`0` when `total === 0`); `failureEnvelope` includes mandatory `error`.
- Host `src/lib/trainerMockHandlers.ts` imports this leaf's fixture (`TRAINER_NOTIFICATIONS_MOCK_TRAINER_NOTIFICATIONS`), so that fixture filename/export is preserved for host compatibility.
- Legacy file naming (`TrainerAccountNotificationsNotifications*`, `utils/*Constants.ts`, `utils/*QueryKeys.ts`, `TrainerAccountNotificationsuse*`) remains for compatibility pending coordinated rename.
- Submodule physical count exceeds 25 production files largely due to WET-isolated copies of `TrainerInfrastructure*` primitives; 5-gate split requires product/route-owner approval.

## V20 Final Source Repair Addendum — 2026-11-01

- Approved source repair groups RBG 1–18 are complete. The global TSX inventory contains zero `focus-visible:ring-primary` occurrences; the dedicated `focus-visible:ring-focus-ring` token is used for focus indicators.
- This leaf includes its module-owned typed MSW scenario registry, registration test, accessible scenario selector, and isolated QueryClient/MSW harness. The harness accepts host-owned session/theme providers instead of inventing host auth or theme behavior.
- The role-wide static source sweep completed with zero TypeScript/TSX syntax parse diagnostics. This leaf's semantic typecheck, Vitest execution, browser/Playwright, accessibility, responsive, backend authorization, and tenant-isolation checks remain `DEFERRED_TO_HOST_RUNTIME` because those host services/configurations are not part of this feature source archive.
- Open external blockers remain ISSUE-005 (Members route documentation conflict) and ISSUE-033 (Earnings pagination response contract); they do not change this leaf's local route or API contracts.
- This feature folder is a portable source module, not a standalone Next.js host application. See the role-root `INTEGRATION_GUIDE.md` for the precise host contracts and release qualifications.

### Gate 10 Reopen Fix Addendum — 2026-12-22
- Aligned `contracts/host-stubs.d.ts` 1:1 with real host `src/lib/api.ts`, `src/lib/session_identity.ts`, and `src/config/env.ts` (replaced legacy `SessionUser` / `activeTenantId` with `UserProfile`).
- Removed stale `activeTenantId` references from `useTrainerAccountNotificationsNotificationsLogic.ts` and `useTrainerAccountNotificationsNotificationsMutations.ts` (matching host `UserProfile`).
- Replaced magic HTTP status codes with `StatusCodes` in `MswBehavior.test.tsx`, `NotificationsApiBehavior.test.ts`, and `ApiResponseSchema.test.ts`, adding `error` on failure envelopes.
- Upgraded `TrainerAccountNotificationsIdempotentMockResponse.ts` to Rule 103 parity (payload fingerprint, `X-Cache: IDEMPOTENCY_HIT` replay header, `409 CONFLICT` / `IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`) and added a matching MSW regression test in `TrainerAccountNotificationsMswBehavior.test.tsx`. (`SecurityAndSafety.test.tsx` is pure unit/component tests with no MSW server needed.)
