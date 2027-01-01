# Feature Specification: superadmin_account_security

## 1. Identity & Ownership
- **Role:** `frontend_superadmin`
- **Domain:** `superadmin_account`
- **Sub-Module:** `account_security` (`superadmin_account_security`)
- **Primary Route:** `/frontend_superadmin/superadmin_account/account_security`
- **Primary Entry Component:** `SuperadminAccountSecurityMain`
- **Status:** Code-level audit & repair complete (BE + FE 1:1 wired, live DB/Redis/browser deferred)

## 2. Purpose & Business Scope
Provides authenticated Superadmin users with credential hardening workflows:
1. Updating the account password with current-password verification, Zod minimum/maximum bounds, confirmation matching, eye visibility toggles, unsaved-changes protection, and UUIDv4 idempotency.
2. Viewing live Two-Factor Authentication (2FA) status and enabling or disabling 2FA with password confirmation and explicit confirmation dialog guard (`useConfirm()`) before disabling 2FA.

## 3. Navigation & Cross-Submodule Links
- Secondary navigation between Personal Information and Security operates strictly through `SUPERADMIN_ACCOUNT_SECURITY_ROUTES.PROFILE_OVERVIEW` (`/frontend_superadmin/superadmin_account/account_profile_overview`).
- Zero business imports from `account_profile_overview` or any other sibling submodule.

## 4. Strict 1:1 API Ownership (`config/superadmin_account_security.url_config.ts`)
Exports strictly `SUPERADMIN_ACCOUNT_SECURITY_ROUTES` and `SUPERADMIN_ACCOUNT_SECURITY_API` (`as const`):
- `GET /api/v1/superadmin/profile/security` (`SUPERADMIN_ACCOUNT_SECURITY_API.BASE`) — Fetch authoritative Superadmin security profile including `twoFactorEnabled` state (1:1 owning `SuperadminAccountSecurityQueryController`, supports `?format=rag` PII-masked projection).
- `PATCH /api/v1/superadmin/profile/password` (`SUPERADMIN_ACCOUNT_SECURITY_API.PASSWORD`) — Update password (`{ currentPassword, newPassword }`) with `Idempotency-Key` header.
- `PATCH /api/v1/superadmin/profile/2fa` (`SUPERADMIN_ACCOUNT_SECURITY_API.TWO_FACTOR`) — Toggle 2FA (`{ enabled, password }`) with `Idempotency-Key` header.
- Non-owning profile mutation/export endpoints (`PATCH /api/v1/superadmin/profile`, `POST /api/v1/superadmin/export-data`) are excluded.
- **Ownership note:** Dedicated `GET /api/v1/superadmin/profile/security` endpoint is wired on `account-security` (`SuperadminAccountSecurityQueryController`), closing the former `CONTRACT_GAP` for strict 1:1 FE ↔ BE ownership.

## 5. Server State, Query Keys & Cache Reconciliation
- Query key factory in `api/superadmin_account_security.query_keys.ts`: `SUPERADMIN_ACCOUNT_SECURITY_QUERY_KEYS.all` and `SUPERADMIN_ACCOUNT_SECURITY_QUERY_KEYS.scoped(scope)`.
- All reads (`useSuperadminAccountSecurityPage`), password invalidations (`useSuperadminAccountSecurityUpdatePasswordMutation`), and 2FA cache writes/invalidations (`useSuperadminAccountSecurityToggleTwoFactorMutation`) use `SUPERADMIN_ACCOUNT_SECURITY_QUERY_KEYS.scoped({ tenantId: user?.tenantId, userId: user?.id })` sourced from `usePermissions().user`.
- Passwords are never cached in Query cache, Zustand, or `localStorage`.
- 2FA mutation writes authoritative `res.data` (`queryClient.setQueryData(scopedKey, ...)`) and invalidates `scopedKey` without optimistic retention on failure.

## 6. Mutation Idempotency & Error Handling Lifecycle
- `useSuperadminAccountSecurityPage` generates deterministic UUIDv4-formatted keys using Web Crypto SHA-256 or deterministic FNV-1a fallback when `crypto.subtle` is absent, reusing keys per attempt intent (`useRef`) across retries.
- `useSuperadminAccountSecurityUpdatePasswordMutation` and `useSuperadminAccountSecurityToggleTwoFactorMutation` inspect `!response.success` and throw `SuperadminAccountSecurityFormApiError` preserving HTTP `statusCode`, `validationErrors`, and backend `res.message`.
- Layered error policy: `utils/SuperadminAccountSecurityFormApiErrors.ts` (`sanitizeServerMessage` + `getSafeSuperadminAccountSecurityErrorMessage`) masks `5xx` messages and stack/internal error strings with localized fallbacks; safe domain errors render plain text (plus mapped inline 400 `validationErrors`).

## 7. Forms, Validation & Guards
- `useSuperadminAccountSecurityForm` binds React Hook Form v7 + `zodResolver(passwordSchema)`.
- Password bounds enforced in `constants/superadmin_account_security.constants.ts`: `MIN_LENGTH = 8`, `MAX_LENGTH = 128`.
- Validation occurs on submit with first-invalid focus + `scrollIntoView`; primary buttons stay clickable on invalid/empty input and disable only when `isSubmitting` or pending mutation (`isSavingPassword` / `isTogglingTwoFA`).
- `useSuperadminAccountSecurityUnsavedChangesGuard` intercepts dirty password edits on `beforeunload`, `popstate`, and internal http/https links via `parseSafeHttpUrl` + `useConfirm()` (fails closed on rejected confirm dialogs).
- Disabling active 2FA requires explicit `useConfirm({ type: 'danger', ... })` confirmation before issuing the mutation (guarded against double-click with `twoFAInFlightRef` and failing closed on rejection).

## 8. Security & Server-Side RBAC Enforcement
- Frontend hides unauthenticated access behind the host Superadmin shell; backend server routes (`/api/v1/superadmin/profile/security`, `/api/v1/superadmin/profile/password`, `/api/v1/superadmin/profile/2fa`) enforce HTTP-only session authentication, CSRF validation, Superadmin role authorization (`SUPERADMIN`), current-password verification, and rate-limiting. Live runtime DB/Redis enforcement is `DEFERRED_TO_HOST_RUNTIME`.
- Password inputs include appropriate `autoComplete` attributes (`current-password`, `new-password`), `lucide-react` `Eye`/`EyeOff` toggles (`size={18} strokeWidth={2}`), and never enable copy-to-clipboard on passwords or secrets.

## 9. PII & Data Classification Table
| Field | Source | Classification | Storage / Masking Policy |
|---|---|---|---|
| `id`, `name`, `role` | `GET /api/v1/superadmin/profile/security` | Internal / Identity | Kept in memory via TanStack Query; never persisted in `localStorage`. |
| `email`, `phone` | `GET /api/v1/superadmin/profile/security` | PII | Unused in security UI views; masked in `?format=rag`; zero logging or telemetry emission. |
| `twoFactorEnabled` | `GET /api/v1/superadmin/profile/security` | Security Flag | Rendered as accessible Enabled/Disabled badge (`ShieldCheck`/`ShieldOff`). |
| `currentPassword`, `newPassword`, `password` | Form input only | Secret Credential | Ephemeral React/RHF state only; cleared after submit; never logged or cached. |

## 10. File & Folder Structure
- Follows 4-tier hierarchy `src/app/frontend_superadmin/superadmin_account/account_security/`:
  - Route files: `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`
  - `config/`: `superadmin_account_security.url_config.ts`
  - `contracts/`: `host-stubs.d.ts`
  - `api/`: `superadmin_account_security.api.ts`, `superadmin_account_security.query_keys.ts`, `superadmin_account_security_api_fetch.api.ts`
  - `constants/`, `types/`, `schemas/`, `utils/`
  - `hooks/`: `useSuperadminAccountSecurityPage.ts`, `useSuperadminAccountSecurityForm.ts`, `useSuperadminAccountSecurityTwoFactorForm.ts`, `useSuperadminAccountSecurityUpdatePasswordMutation.ts`, `useSuperadminAccountSecurityToggleTwoFactorMutation.ts`, `useSuperadminAccountSecurityUnsavedChangesGuard.ts`
  - `components/`: `SuperadminAccountSecurityMain.tsx`, `SuperadminAccountSecurityPageSuspenseSkeleton.tsx`, `SuperadminAccountSecuritySectionErrorBoundary.tsx`, `security_form/SuperadminAccountSecurityForm.tsx`
  - `locales/`: `account_security_en.json`, `account_security_hi.json`
  - `mocks/`, `tests/`

## 11. Next.js Route Boundaries
- `page.tsx` exports route `Metadata` and wraps `SuperadminAccountSecurityMain` in `Suspense` with `SuperadminAccountSecurityPageSuspenseSkeleton`.
- `loading.tsx` delegates to `SuperadminAccountSecurityPageSuspenseSkeleton`.
- `error.tsx` renders non-technical localized alert fallback with `<h1>` landmark and `Retry` (`reset()`) button.
- `not-found.tsx` renders branded 404 recovery with `<h1>` landmark linking to `SUPERADMIN_ACCOUNT_SECURITY_ROUTES.MAIN`.
- `SuperadminAccountSecuritySectionErrorBoundary.tsx` isolates runtime failures within `security_form` with `useId()` `aria-labelledby` and `focus-visible:ring-offset-page`.

## 12. Visual Design System & Token Compliance
- 100% semantic design tokens (`bg-card`, `bg-input`, `bg-primary text-on-primary`, `bg-danger text-on-danger`, `bg-success text-on-success`, `bg-danger-bg text-danger-text`, `bg-success-bg text-success-text`, `border-border`, `border-border-input`, `border-border-focus`, `ring-focus-ring`, `text-page-title`, `text-section-title`).
- Zero hardcoded hex colors, zero inline `style={{}}`, zero arbitrary CSS variable brackets, zero opacity modifiers on semantic classes.

## 13. Motion & Reduced-Motion Compliance
- All animations and transitions use `motion-safe:` (`motion-safe:animate-pulse`, `motion-safe:animate-spin`, `motion-safe:transition-colors`, `motion-safe:transition-all`, `motion-safe:active:scale-95`) paired with `motion-safe:duration-base`.

## 14. Responsive Layout & Breakpoints
- Static responsive class review across 320px through 1920px: header stacks vertically on narrow mobile (`flex-col sm:flex-row`), skeletons/buttons carry `max-w-full`, forms constrain `min-w-0` and avoid horizontal overflow, action buttons meet `min-h-11` (`44px`) and `aria-busy`, icon buttons meet `min-w-11 min-h-11` (`44x44px`), and button labels retain `min-w-36` stability during loading states. Live browser viewport testing waived by user.

## 15. Accessibility (WCAG 2.2 AA)
- Associated `<label htmlFor>` on every input, `aria-required="true"`, `aria-invalid`, `aria-describedby` linking to `role="alert"` field errors, and non-color-only 2FA status icons (`ShieldCheck`/`ShieldOff` + text).
- Keyboard focus visibility via `focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2`.

## 16. Localization (i18n)
- Exclusive feature namespace `superadmin_account_security` across `account_security_en.json` and active Devanagari `account_security_hi.json` with 100% key parity and UTF-8 encoding without BOM.
- Host-shared secondary navigation keys (`superadmin_account_profile.ui.personal_information`, `superadmin_account_profile.ui.security`) retained only where required by parent `superadmin_account/layout.tsx`.

## 17. Logging & Telemetry Privacy
- Uses `@/lib/logger` (zero `console.log`/`console.error`/`console.warn` in production code).
- Zero password, token, email, or phone values emitted in telemetry or error logs.

## 18. Data Tables & Empty States
- Feature surface is an interactive credential-management form rather than a paginated data table; loading skeleton and error retry banners prevent empty flash states.

## 19. Dependencies & Host Compatibility
- Locked stack only: Next.js, Tailwind CSS v4, TanStack Query v5, React Hook Form v7, Zod v4, `next-intl`, `lucide-react`, `@/lib/toast` (`sonner` wrapper).
- External host contracts declared strictly inside `contracts/host-stubs.d.ts` (**5/7** approved host infra declarations: `@/lib/api`, `@/lib/logger`, `@/lib/toast`, `@/components/ui/Feedback/ConfirmProvider`, `@/lib/usePermissions`).

## 20. Verification, Run & Test Harness
- Unit & component tests (Vitest + RTL):
  `npx vitest run src/app/frontend_superadmin/superadmin_account/account_security`
  Covers URL/API contract, API fetch & error mapping, password mutation idempotency & 400 validation errors, 2FA mutation cache reconciliation & disable confirmation, main loading/error/ready states, and form validation/eye toggles.
- Browser development harness:
  `tests/harness/SuperadminAccountSecurityDevelopmentHarness.tsx` using MSW scenarios (`ACTIVE`, `EMPTY`, `SERVER_500`, `TIMEOUT`, `UNAUTHORIZED`) via `@/lib/api` live pipeline.
- Isolated EN/HI test harness:
  `tests/harness/SuperadminAccountSecurityHarness.tsx` (`locale?: 'en' | 'hi'`) and `tests/components/SuperadminAccountSecurityI18n.test.tsx`.
- End-to-End tests:
  `playwright_E2E/frontend_superadmin_e2e/superadmin_account/superadmin_account_security_e2e.spec.ts` checking route rendering and zero horizontal overflow at `320px` and `1280px`.

## 21. Portability & Host Decoupling
- Self-contained within `account_security/` using `@/` absolute paths and `contracts/host-stubs.d.ts`.
- Zero barrel exports (`index.ts`), zero relative imports (`../`, `./`), zero cross-submodule imports.

## 22. Known Constraints & Audit Sign-Off
- Requires live backend endpoints `/api/v1/superadmin/profile/security`, `/api/v1/superadmin/profile/password`, and `/api/v1/superadmin/profile/2fa` returning canonical `ApiResponse<T>` envelopes.
- Production mode uses 100% live API transport via `@/lib/api` with zero mock fallbacks.
