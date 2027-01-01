---
module_id: auth_login_credentials_and_demo_access
role: frontend_auth
source: frontend-auth-v17-PARTIAL-rbg2.zip
status: SOURCE_MIGRATED_WITH_OPEN_P0_DEVIATIONS
baseline_frozen: true
runtime_verified: false
---

# login_credentials_and_demo_access — Source-based feature contract

## 1. Scope and Non-Scope

Owns Credential login and privately gated demo session issuance. Password recovery is not implemented in supplied source.

## 2. Screen Inventory

Credential sign-in UI with loading, error and not-found boundaries; standalone demo role chooser.

## 3. Navigation Contract

The public-facing legacy URLs remain exact; aliases are route-only adapters. Group-specific index GET navigates safely to the existing login page.

## 4. API Contract

Historical frontend contract: GET /frontend_auth/auth/login; POST /frontend_auth/auth/session; POST /frontend_auth/auth/demo_login; POST /frontend_auth/auth/demo-login. Verified upstream: POST /auth/login. Backend route shapes are in owner-local schemas/config; no password-reset API is asserted.

## 5. Query Key Registry

Login uses owner-local query key registry; Logout/Session own server operations and do not create new browser query keys.

## 6. Mutation Inventory

Login UI, credential/demo request validation, role redirect, dynamic loading/error/not-found components. All mutations preserve the pre-migration HTTP methods and idempotency behavior.

## 7. Permissions and Role Rules

Only verified source role union SUPERADMIN, ADMIN, MANAGER, TRAINER; private demo gate disabled in production. No client-supplied tenant selection.

## 8. State Ownership

Login credentials (email/password), demo role, AuthUser; CSRF-safe HttpOnly cookies. Local forms own React Hook Form state; test/demo sessions remain in one server-side registry.

## 9. Offline and Reconnect Behavior

Backend/network failure behavior is retained; no speculative offline auth or persistent browser token storage was added.

## 10. Security and PII Rules

HttpOnly cookie flags, no-store upstream semantics, UUIDv4 mutation keys, error sanitization, no client secret or token body exposure.

## 11. Accessibility Requirements

Existing login code uses semantic theme utilities, associated form labels and translation keys; browser WCAG 2.2 AA run is deferred, not passed.

## 12. Background Tasks

No unapproved asynchronous background work is created. Cookie expiry applies according to existing session constants.

## 13. Feature Flags

Private AUTH_DEMO_MODE permits fixture login only outside production. No new feature flags.

## 14. Cache Invalidation

Authentication/session mutations preserve the original route behavior; downstream dashboard cache invalidation remains host-dependent.

## 15. Migration and Rollback

Source-to-target move ledger, route preservation matrix, and rollback guidance are inside auth/docs; restore prior ZIP to roll back.

## 16. Test Coverage Map

Login-local React/validation/API tests remain under `tests/`; 5 cross-owner legacy route integration tests, all assertions unchanged, are stored under `auth/route_contract_tests/` at the role-level integration boundary. `tests/AuthLoginCredentialsAndDemoAccessHarness.test.ts` tests the local MSW error scenario. Browser route smoke stays in `auth/playwright_E2E/`. No hosted tests have yet been executed.

## 17. Architecture Exceptions

Domain-local raw server transport; shared mutable demo registry still imported from session. Historical route-only compatibility shims under frontend_auth/auth/ are a recorded structural exception pending verified host rewrites.

## 18. Known Contract Gaps

Password reset backend contract not found. Host apiFetch server raw status guarantee not supplied. Runtime/browser and CI are not verified.

## 19. Rule Compliance Checklist

Canonical 84-rule/14-gate/43P source re-audit is tracked in RE_AUDIT_CHECKLIST_RESULT.md; open P0 means NOT compliant.

## 20. Standalone Run, Mock & Test Harness

RBG5 replaced the metadata-only bootstrap with `tests/harness/bootstrap.ts` exporting the MSW v2 `mockServer`, `installMockServer`, `resetMockServer`, `closeMockServer`, and `useLoginMockHandlers`; the default scenario uses the existing verified Login-owned `unavailableLogin` handler. `tests/harness/AuthLoginCredentialsAndDemoAccessHarness.tsx` mounts the actual Login surface with a test-only TanStack Query client and `NextIntlClientProvider` using the module's English locale. The project host must provide the declared `@/components/ThemeToggle`/core contracts and a compatible Next/Vitest/JSDOM/MSW environment. No production backend or credential success path has been invented; a standalone error scenario is executable once host deps are supplied. See `AuthLoginCredentialsAndDemoAccessHarness.test.ts`. The host build and test run remain NOT_VERIFIED.

## 21. Module Portability & Host Integration Guide

Copy the immediate Tier-4 folder into a compatible host with Next.js App Router, @/* to src/* alias and declared core adapters. Do not copy auth business files into global shared folder. Rewrite old URLs only after successful route-method integration proof.

## 22. Deliverables & Version History

Generated in the RBG03–RBG12 continuation. This document records source migration only and does not certify complete RBG closure or host execution.

## Unit 1 Audit & Fix Addendum — 2026-12-22

- Replaced bare semantic foreground classes (`text-success` ×2 in `AuthLoginCredentialsAndDemoAccessLoginCredentialFields.tsx`, `text-primary` in `AuthLoginCredentialsAndDemoAccessLoginDemoActions.tsx`, `text-danger` in `AuthLoginCredentialsAndDemoAccessLoginErrorBoundaryFallback.tsx`) with AA `text-*-text` tokens and added `aria-hidden="true"` directly on `CircleAlert`.
- Added `motion-reduce:hidden` fallback on `Loader2` spinners in `AuthLoginSubmitButton.tsx` and `AuthLoginDemoActions.tsx`.
- Added DTO email `maxLength={254}` + Zod `.max(254)` in `AuthLoginCredentialsAndDemoAccessLoginFormSchema.ts` and `AuthLoginCredentialsAndDemoAccessSchema.ts`, plus `handleInvalidSubmit` focus & `scrollIntoView({ block: 'center', behavior: 'smooth' })` in `useAuthLoginCredentialsAndDemoAccessLoginForm.ts` / `AuthLoginCredentialsAndDemoAccessLoginForm.tsx`.
- Updated stale token names in `auth_login_credentials_and_demo_access_theme_contract.md`.
- **Known Retained Notes (Non-Destructive):** Folder name contains `_and_` (Gate 11 candidate — not renamed without approval); `locales/{en,hi}.json` keep registered filenames; `RAW_FETCH` (×2) and `LOCAL_STORAGE` (×1) scan hits are test-only mocks/assertions; added `@/config/env` ambient stub in `contracts/host-stubs.d.ts`, while `AuthLoginCredentialsAndDemoAccessLoginMain.tsx` still imports host-coupled `@/components/gymsmart/{GymSmartLogin,auth}` and `AuthLoginCredentialsAndDemoAccessDemoButtons.test.tsx` imports `@/lib/mockApiHandler` + `@/app/frontend_auth/auth/demo_login/route` (flagged honestly for standalone portability); password reset backend contract and host `apiFetch` raw-`Response` guarantee remain absent (`CONTRACT_MISSING`); live backend, 7-width/`axe-core`/contrast, and Playwright E2E remain `DEFERRED_TO_HOST_RUNTIME`.

## Unit 1 FE↔BE Integration Audit & Fix Addendum — 2026-12-28

- **1:1 Backend Route Prefix Fixed (P0):** Updated `config/auth_login_credentials_and_demo_access.url_config.ts` from `/auth/login` & `/auth/me` to `/api/v1/auth/login` & `/api/v1/auth/me` matching NestJS global URI versioning (`backend/src/main.ts`).
- **Gateway Error & Replay Parity Fixed (P0):** Updated `AuthLoginCredentialsAndDemoAccessSessionRouteHandler.ts`, `AuthLoginCredentialsAndDemoAccessServerConstants.ts`, `AuthLoginCredentialsAndDemoAccessErrorConstants.ts`, and `AuthLoginCredentialsAndDemoAccessLoginErrorMessageUtilities.ts` to preserve `400` `validationErrors[]`, `401 AUTH.LOGIN.BACKEND_REJECTED`, `403 AUTH.LOGIN.ACCOUNT_INACTIVE`, `409 AUTH.REQUEST.IDEMPOTENCY_CONFLICT`, `429 AUTH.ACCOUNT.LOCKED` / `SYSTEM.RATE_LIMIT.EXCEEDED`, and forward `X-Cache: IDEMPOTENCY_HIT` replay header (never swallowing `409`/`429` as `502` or mislabeling `403` inactive account as wrong password).
- **DTO Bounds & Icon System Aligned (P1):** Aligned `email max(254)` and `password max(128)` across `AuthLoginCredentialsAndDemoAccessServerSchemas.ts`, `AuthLoginCredentialsAndDemoAccessSchema.ts`, `AuthLoginCredentialsAndDemoAccessLoginFormSchema.ts`, and `AuthLoginCredentialsAndDemoAccessLoginCredentialFields.tsx` (`maxLength={128}`) matching backend `AuthLoginCredentialsDto`. Normalized Lucide icons to `size={18} strokeWidth={2}` (`WEB_FRONTEND_UI_UX_DESIGN.md` §9a).
- **Dead CSS Removed (P2 / Rule 31):** Deleted unreferenced `components/AuthLoginSurface.css` (0 references across `frontend/`; held deprecated gradients and wrong `--animate-duration-base` variable).
- **Regression Test Added:** Created `tests/AuthLoginCredentialsAndDemoAccessSessionRouteHandler.test.ts` verifying `200` + `X-Cache: IDEMPOTENCY_HIT` + HttpOnly cookies + `/api/v1/auth/login` + `400`/`403`/`409`/`429` parity.
- **Honest Retained Gaps / Host Notes:** `frontend/.env.local` omits `NEXT_PUBLIC_API_URL` (falls back to `http://localhost:3000` in `src/config/env.ts` instead of backend `:4000` — `CONFIG_DRIFT` outside submodule boundary); `AuthLoginCredentialsAndDemoAccessLoginMain.tsx` delegates UI to host `@/components/gymsmart/GymSmartLogin.tsx` (which hardcodes English strings and gates quick-access buttons on `NODE_ENV === 'development'` instead of `NEXT_PUBLIC_AUTH_DEMO_MODE`, outside submodule write boundary); local Redis (`127.0.0.1:6379`) is not running (`REDIS_ENABLED=false`, so lockout fails open in local dev); live browser Playwright/7-width/axe-core E2E remain `DEFERRED_TO_HOST_RUNTIME`.

## Unit 1 Host Approval Addendum — 2026-12-28

- **Host `frontend/src/components/gymsmart/GymSmartLogin.tsx` & `auth.ts` Fixed (User Approved):** Replaced all hardcoded English UI strings with `next-intl` `useTranslations('AUTH_LOGIN')` backed by `locales/{en,hi}.json`; replaced raw `<a>` brand link with Next.js `<Link>` and raw `<img>` ribbon (removing `eslint-disable`) with Next.js `<Image>`; gated quick-access demo buttons on `env.NODE_ENV !== 'production' && env.NEXT_PUBLIC_AUTH_DEMO_MODE === 'true'` (`showQuickAccess` prop passed from `AuthLoginMain`); added `useAuthLoginUnsavedChangesGuard(Boolean(email || password) && !pending)`; added `maxLength={254}` / `maxLength={128}`; propagated field-level `validationErrors[]` via `LoginSubmissionError` with focus on the first invalid field; raised `.quickAccessButton` minimum target size to `44×44px` in `GymSmartLogin.module.css`.
- **Localized Safe Error Messages:** Added `ERRORS.*` keys to `locales/{en,hi}.json` and updated `AuthLoginFormTranslationKeys` + `AuthLoginErrorMessageUtilities.getSafeMessage` to return `translate(...)` for every error code (EN & HI parity verified).
- **MSW Scenario Envelope Parity:** Added canonical `requestId` to `AuthMockBrowserScenarioHandlers.ts` (`unavailableLogin`).
- **Local Env Fixed:** Added `NEXT_PUBLIC_API_URL=http://127.0.0.1:4000` to `frontend/.env.local`.
- **User-Approved Deferrals:** Local Redis (`127.0.0.1:6379`, `REDIS_ENABLED=false`), live browser E2E/7-viewport/WCAG `axe-core` checks, and `smart_gym_master` pending non-auth drift migrations (`24/38`, `users: 0`) are explicitly deferred (`DEFERRED_BY_USER` / `DEFERRED_TO_HOST_RUNTIME`).

