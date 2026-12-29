---
schema_version: "2.11"
role: trainer
domain: trainer_account
submodule: account_security
mode: B_AUDIT_REPAIR
baseline: frontend-trainer-v19.zip
status: SOURCE_REPAIRED_V20_RUNTIME_NOT_VERIFIED
source: frontend-trainer-v8-PARTIAL-rbg30.zip
---

# Trainer Account Security — Autonomous Feature Contract

## 1. Purpose
Password and account security. Preserves existing implementation from `trainer_profile/`.

## 2. Owners and Scope
Owner: `src/app/frontend_trainer/trainer_account/account_security/`. No child feature-submodule. Route entries and code live inside this leaf.

## 3. User Stories
- As an authenticated trainer, open the account-security route, load the profile query required by the security view, and retry that request when it fails.
- Enter the current password, a new password, and its confirmation; the form requires a current password, enforces the documented minimum length, and rejects a confirmation that does not match.
- Toggle visibility independently for each password field and submit the change; the pending state disables repeat submission and the module displays the mutation result. Credential mutation and its idempotency lifecycle are owned only by this leaf.

## 4. Routes and Navigation
Canonical UI route: `/frontend_trainer/trainer_account/account_security`. This leaf owns the route entry and is listed in `CANONICAL_ROUTE_MANIFEST.json`. No removed legacy `/trainer/...` UI route or compatibility adapter is shipped or claimed by this role archive. Host menus, bookmarks, and authentication callbacks must target the canonical route; any inbound redirect is a separate host-owned decision and is not asserted here. Backend `/trainer/...` API endpoints are independent contracts and remain unchanged.

## 5. Entities and Aggregate
Only source-declared entity/DTO schemas from `schemas/TrainerAccountSecurityProfileApiSchema.ts, schemas/TrainerAccountSecurityProfileSchema.ts` are authoritative.

## 6. Permissions and Tenant Boundary
Host `TrainerInfrastructureRoleGuard` and backend authorization remain in force. Tenant authority requires host/API confirmation; never fabricate role grants.

## 7. API Contracts
API file evidence: api/TrainerAccountSecurityProfileApi.ts. Owning URL config: `config/trainer_account_security.url_config.ts`. Never create guessed endpoints.

## 8. Types and Response Shapes
TypeScript entity contracts retained from legacy code under `types/`; runtime Zod sources retained under `schemas/` where present.

## 9. Data Queries and Cache
TanStack Query v5 owns server state; client-only UI state remains module-local. Required UI helpers were copied into this leaf; no direct role-wide infrastructure or sibling business imports remain in the canonical leaf.

## 10. URL and Filter State
Canonical route: `/frontend_trainer/trainer_account/account_security`. Query parameters are limited to those defined in this leaf’s URL config and documented above; host navigation should link to this canonical route. Host redirects are outside the supplied role archive and are not implied by this feature contract.

## 11. UI Composition
Real component sources: TrainerAccountSecurityMain.tsx, TrainerAccountSecurityProfileSecurityView.tsx.

## 12. Forms and Validation
Preserve existing RHF/Zod workflows where found; backend 400 mapping requires verified host API behavior. No feature removal.

## 13. Actions and Mutations
Actions from source API/hooks remain; mutation idempotency expected and must be verified with host transport in integration.

## 14. Loading Empty Error and Not Found
Leaf `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx` exist; UI-level error/empty handling inherited where implemented.

## 15. Accessibility and Responsive
Semantic Tailwind tokens, keyboard/focus rules, ≥44px touch targets and WCAG 2.2 AA required; full assistive/browser audit pending.

## 16. Localization and Formatting
Existing EN/HI locale resources copied when supplied. Host namespace registration needs confirmation.

## 17. Security Privacy and Logging
Do not persist business data in localStorage or leak auth/tenant/PII; isolated security scan required before release.

## 18. Tests and Regressions
Tests in leaf: no pre-existing source test in this isolated leaf; new Playwright routing tests included at role ZIP level. Execution not claimed.

## 19. Dependency Manifest and Boundary
No sibling-leaf or role-wide infrastructure imports are present in this canonical leaf per v11 static dependency scan. Host API, authorization, locale aggregation and runtime integration still require verification.

### Post-v10 isolated primitive ownership (source-verified)
This submodule owns its copied generic UI/hooks/types dependencies under its local `components/`, `hooks/`, `api/`, `schemas/`, `state/`, `types/` and `utils/` folders. These are WET-local copies of the formerly role-wide `trainer_infrastructure` helpers. Other business leaves are not imported. Where local confirmation or realtime hooks are consumed, a route-local `layout.tsx` provides matching contexts; the role shell retains shared contexts for canonical role navigation; no legacy UI route adapter is claimed. This is a source-verified dependency claim, NOT a standalone TypeScript or browser-runtime pass. Backend business operations and URL config are retained from v10. Host package/API/auth/tenant integration remains not verified.

## 20. Standalone Run and Mock Harness

Canonical module-owned scenario registry: `mocks/scenarios/trainer_account_account_security.scenarios.ts`. It exposes `ACTIVE_RECORDS`, `EMPTY_DATA`, `SERVER_500_ERROR`, `NETWORK_TIMEOUT` (15,000 ms), `UNAUTHORIZED_401`, and `FORBIDDEN_403`; the harness bootstrap re-exports its typed factory. Apply one handler to the module's existing MSW server using the leaf's existing GET URL and a schema-shaped fixture. Runtime execution remains `DEFERRED_TO_HOST_RUNTIME` because this source package intentionally excludes the host dependency manifest and installed runner.

`tests/harness/bootstrap.ts` and `contracts/host-stubs.d.ts` exist. Standalone compilation is NOT VERIFIED until installing an isolated npm harness and running tests.


- Module-owned MSW fixtures and handlers are in `mocks/fixtures/` and `mocks/handlers/`; these reproduce the existing verified client-side API contract and keep mutable response state local to this submodule. Mock execution requires the host MSW runtime and is not equivalent to live backend verification.

## 21. Portability Guide
Copy only this leaf into a compatible Next.js App Router host; map @/* to src/*; wire approved API, auth, i18n, MSW and logger adapters. Run `npm ci`, `tsc --noEmit`, `vitest run`, Playwright and `npm run build`.

## 22. Verification and Definition of Done
RBG 49–51 source migration staged. Static syntax/import/sibling checks run separately and linked in delivery manifest. Full host typecheck, tests, auth and WCAG remain NOT_VERIFIED.

### V12 localization ownership verification
Both English and Hindi leaf resources include verbatim `TRAINER_INFRASTRUCTURE` and `TRAINER_SHELL` namespaces from the supplied role locale source. This supports standalone translation resolution; host `next-intl` locale aggregation is still NOT_VERIFIED.

### v15 — Deterministic mutation mock replay

The module-owned MSW mutation handlers replay successful responses scoped by HTTP method, URL and supplied `Idempotency-Key`. Parallel requests with the same key share one in-flight result; failed responses can be retried; requests without a key retain the original mock behavior. The implementation is self-contained in `mocks/utils/TrainerAccountSecurityIdempotentMockResponse.ts`, with an exported reset function for isolated tests. Backend API URL contracts and response shapes are unchanged. This is offline mock behavior only, not a claim about backend idempotency enforcement.

## URL Constant Ownership and Alias Map

This leaf participates in the **Profile URL constants** family. The owning leaf is `account_personal_profile`; the sibling leaf is `account_security`. The duplicate exported identifiers are module-local URL-config declarations, not a shared cross-leaf runtime API. This map records semantic ownership only; it does not create new exports or change endpoint values.

| Concern | Canonical owner | Sibling leaf | Preserved values |
|---|---|---|---|
| UI routes | `account_personal_profile` | `account_security` | `/frontend_trainer/trainer_account/account_personal_profile; /frontend_trainer/trainer_account/account_security` |
| Backend API paths | `account_personal_profile` | `account_security` | `/trainer/profile; /trainer/trainer_profile/password` |

All UI navigation targets the canonical `/frontend_trainer/...` routes above. The `/trainer/...` values in the backend row are API contracts, not public UI routes, and remain byte-for-byte unchanged. No route restoration, redirect, endpoint rename, or backend contract change is included in this documentation repair.


### RBG 2 — profile mutation ownership

The Security leaf owns profile context read and password update only. The unused profile PATCH API method, profile-update mock handler, and Security-local profile-update payload type have been removed. The active password API, password validation, password form, and profile GET behavior remain unchanged.

## Known Contract & Host Gaps (Updated 2026-12-29)
- Backend owner exists at `backend/src/backend-trainer/trainer-modules/trainer-account/account-security/` serving `GET /api/v1/trainer/trainer_profile/security` and `PATCH /api/v1/trainer/trainer_profile/password`.
- `url_config.ts` now uses 1:1 owned `/api/v1/trainer/trainer_profile/security` (removed sibling `account-personal-profile` `/trainer/profile` read) and `/api/v1/trainer/trainer_profile/password`.
- `useTrainerAccountSecurityProfileLogic.ts` and `useTrainerAccountSecurityProfileMutations.ts` now consume `usePermissions()` (`@/lib/usePermissions`, backed by `getVerifiedSessionUser()` + `subscribeSessionInvalidated()`). Host `UserProfile` omits `branchId` (`CONTRACT_MISSING`), defaulting safely to `null` (`all` scope bucket).
- `TrainerAccountSecurityuseTrainerInfrastructureFeedback.ts` now imports `@/lib/toast` (wrapping `sonner` with deterministic `{ id }`).
- Host `src/config/env.ts` lacks Zod validation (out of Unit 3 scope).

## Unit 3 Integrated FE+BE Repair Addendum — 2026-12-29
- Resolved P0 1:1 ownership: replaced sibling `GET /trainer/profile` read with owning `GET /api/v1/trainer/trainer_profile/security` and rendered live MFA, active session count, and account active posture telemetry.
- Aligned both API paths in `url_config.ts` to `/api/v1/trainer/trainer_profile/{security,password}` and isolated query key namespace to `trainer_account_security`.
- Migrated legacy `getUser()` to `usePermissions()` and raw `sonner` to `@/lib/toast`; added matching stubs in `contracts/host-stubs.d.ts`.
- Added in-memory password attempt signature comparison to rotate `Idempotency-Key` when user edits password fields after a failed save (reuses key on identical retry; zero plaintext persistence).
- Aligned `TrainerAccountSecurityTrainerPasswordFormSchema` with backend `@MaxLength(128)` (`ERR_PASSWORD_TOO_LONG` in EN+HI) and upgraded MSW handlers/idempotency replay helper to emit `400 VALIDATION.DTO.FAILED` + `validationErrors[]`, `X-Cache: IDEMPOTENCY_HIT`, and `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`.
- Live browser/Playwright/Redis runtime verification remain `DEFERRED_TO_HOST_RUNTIME`.

## Unit 3 Source Repair Addendum — 2026-12-22
- Aligned `contracts/host-stubs.d.ts` 1:1 with host `src/lib/api.ts`, `src/lib/socket.ts`, and added missing `@/config/env` stub (`STANDALONE_TSC_EXIT=0`).
- Added `TrainerSecurityDomainError` so `passwordForm.setError('root', ...)` and toasts never leak raw JS/network `error.message` (Rule 14).
- Upgraded `TrainerAccountSecurityMain.tsx` dirty guard to intercept in-app `<Link>` navigation via an accessible dialog alongside `beforeunload` (Rule 79).
- Added `TrainerAccountSecuritySectionErrorBoundary` wrapping `SecurityView` (Rule 9), `scrollIntoView({ block: 'center' })` on invalid submit focus + `maxLength={128}` on password inputs (Rule 15B), semantic `text-danger-text` on `error.tsx` and inline validation copy, and `motion-reduce:hidden` spinner fallback.
- Upgraded `mocks/scenarios/trainer_account_account_security.scenarios.ts` to use `StatusCodes` and include `error` on failure envelopes; added `resetTrainerAccountSecurityMockState()` in mock handlers.
- Removed redundant type re-export facades from `ProfileConstants.ts` and `ProfileViewUrlUtils.ts`.
- Added `aria-pressed` and `aria-controls` to password visibility toggles; added `Escape` dismissal, backdrop dismissal, Stay auto-focus, `aria-describedby`, and trigger focus restoration to the unsaved-changes dialog.
- Fixed `border-border-input` in `ScenarioSelector.tsx`, `text-text-secondary` in `Harness.tsx`, deduplicated `trainer_account_security_theme_contract.md`, and fixed `route` variable shadowing in `account_security.spec.ts`.
- Restricted `profilePhotoUrl` to `http:`/`https:`, scoped query keys/invalidations with `tenantId`/`branchId`/`userId`, replaced magic `400`/`599` with `StatusCodes.BAD_REQUEST`, added EN/HI keys (`TEXT_SECTION_ERROR_*`, `errors.*`), fixed async `waitFor` race in `TrainerAccountSecurityMswBehavior.test.tsx`, and added `TrainerAccountSecuritySecurityAndSafety.test.tsx`.

### Gate 10 Reopen Fix Addendum — 2026-12-22
- Aligned `contracts/host-stubs.d.ts` 1:1 with real host `src/lib/api.ts`, `src/lib/session_identity.ts`, and `src/config/env.ts` (replaced legacy `SessionUser` / `activeTenantId` / `gymId` with `UserProfile`).
- Removed stale `activeTenantId` and `gymId` references from `useTrainerAccountSecurityProfileLogic.ts` and `useTrainerAccountSecurityProfileMutations.ts`.
- Normalized `text-danger`/`text-warning`/`text-info`/`text-success` to `text-*-text` in `TrainerAccountSecurityMain.tsx` and `TrainerAccountSecurityProfileSecurityView.tsx`.
- Replaced magic HTTP status codes with `StatusCodes` in `MswBehavior.test.tsx` and `ApiResponseSchema.test.ts`, adding `error: string` on failure envelopes.

## V20 Final Source Repair Addendum — 2026-11-01

- Approved source repair groups RBG 1–18 are complete. The global TSX inventory contains zero `focus-visible:ring-primary` occurrences; the dedicated `focus-visible:ring-focus-ring` token is used for focus indicators.
- This leaf includes its module-owned typed MSW scenario registry, registration test, accessible scenario selector, and isolated QueryClient/MSW harness. The harness accepts host-owned session/theme providers instead of inventing host auth or theme behavior.
- The role-wide static source sweep completed with zero TypeScript/TSX syntax parse diagnostics. This leaf's semantic typecheck, Vitest execution, browser/Playwright, accessibility, responsive, backend authorization, and tenant-isolation checks remain `DEFERRED_TO_HOST_RUNTIME` because those host services/configurations are not part of this feature source archive.
- Open external blockers remain ISSUE-005 (Members route documentation conflict) and ISSUE-033 (Earnings pagination response contract); they do not change this leaf's local route or API contracts.
- This feature folder is a portable source module, not a standalone Next.js host application. See the role-root `INTEGRATION_GUIDE.md` for the precise host contracts and release qualifications.
