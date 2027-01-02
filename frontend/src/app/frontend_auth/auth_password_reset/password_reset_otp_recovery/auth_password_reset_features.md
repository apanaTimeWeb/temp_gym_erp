---
submodule: password_reset_otp_recovery
role: auth
domain: auth_password_reset
api_base: /api/v1/auth/password-reset
status: repaired_unit_4
version: 1.0.0
---

# `auth_password_reset` — Frontend Feature Spec (22 Sections)

## 1. Identity & Purpose
3-step self-service OTP password recovery (`REQUEST` → `VERIFY` → `CONFIRM` → `DONE`) using canonical `apiFetch<T>`, RHF v7 + Zod v4, and `next-intl` EN/HI locales.

## 2. 1:1 Backend Pairing
Pairs 1:1 with `backend/src/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery` (BE Unit 1).

## 3. Routes
- Domain redirect: `/frontend_auth/auth_password_reset` → `/frontend_auth/auth_password_reset/password_reset_otp_recovery`
- Leaf route: `/frontend_auth/auth_password_reset/password_reset_otp_recovery`

## 4. API Endpoints (`url_config.ts`)
- `POST /api/v1/auth/password-reset/request`
- `POST /api/v1/auth/password-reset/verify`
- `POST /api/v1/auth/password-reset/confirm`

## 5. Forms & Validation
RHF v7 + `zodResolver` + Zod v4 matching BE DTO bounds (`email <= 254`, `otpCode = /^\d{6}$/`, `newPassword 8..128`, `confirmPassword` match).

## 6. Idempotency & Double-Submit Guard
UUIDv4 `Idempotency-Key` generated once per intent (`useRef`), reused on retries, cleared on success; submit disabled while `busy`.

## 7. Unsaved Changes Guard
`useAuthPasswordResetUnsavedGuard(isDirty)` protects dirty forms from accidental browser unload.

## 8. Password Visibility Toggles (Rule 23)
Accessible eye toggle buttons (`44×44px`) on both `newPassword` and `confirmPassword` fields.

## 9. Error Handling & Safe Messages
Maps backend `errorCode` (`AUTH.RESET.OTP_INVALID`, `AUTH.RESET.TOKEN_INVALID`, `SYSTEM.RATE_LIMIT.EXCEEDED`, `NETWORK_ERROR`) to localized `AUTH_PASSWORD_RESET.ERRORS.*`. Zero raw `err.message`.

## 10. Loading / Error / Not-Found Boundaries
Includes `loading.tsx` skeleton, `error.tsx` retry boundary, and `not-found.tsx`.

## 11. Theme Tokens
Uses semantic tokens only (`bg-page`, `bg-card`, `bg-input`, `bg-primary`, `text-on-primary`, `text-danger-text`, `bg-success-bg`, `text-success-text`, `border-border-input`).

## 12. Responsive & Touch Targets
Single-column `max-w-md` layout; all controls `min-h-11` (`44px`).

## 13. Accessibility (WCAG 2.2 AA)
`aria-invalid`, `aria-describedby`, `role="alert"`, `role="status"`, `focus-visible:ring-2`, `motion-safe:` animations.

## 14. Localization (EN/HI)
Namespace `AUTH_PASSWORD_RESET` in `auth_password_reset_{en,hi}.json`, registered in `messages.ts` & `messages-hi.ts`.

## 15. Security & Privacy
Zero `localStorage`/`sessionStorage`, zero raw `fetch()`, zero credentials logged, `resetToken` cleared from React state on completion.

## 16. Component Hierarchy
`page.tsx` → `AuthPasswordResetMain` → `RequestForm` / `VerifyForm` / `ConfirmForm` → `useAuthPasswordResetFlow` → `auth_password_reset.api.ts`.

## 17. Line Ceilings
All files well below Rule 15 ceilings.

## 18. Isolation & Imports
Zero sibling imports; `@/` absolute imports only.

## 19. Contract Host Stubs
`contracts/host-stubs.d.ts` matches `@/lib/api` 1:1 (1/7 infra slots).

## 20. Harness & Testing
Vitest + RTL suite in `tests/AuthPasswordReset.test.tsx` testing EN/HI parity, validation, eye toggle, 3-step happy path, and safe error mapping.

## 21. Portability
Self-contained inside `password_reset_otp_recovery/`; host locale registration only.

## 22. Deliverables & Verification Status
`typecheck`, `eslint`, `i18n:merge`, and `vitest` executed and verified.
