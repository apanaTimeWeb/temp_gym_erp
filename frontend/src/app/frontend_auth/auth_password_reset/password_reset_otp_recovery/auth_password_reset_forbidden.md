# Forbidden Rules — `auth_password_reset`

1. Raw `fetch()` / `axios` forbidden — always use `@/lib/api` `apiFetch<T>`.
2. Hardcoded English strings forbidden — use `useTranslations('AUTH_PASSWORD_RESET')`.
3. Rendering raw `err.message` or stack traces forbidden.
4. Storing `resetToken`, OTP, or passwords in `localStorage`/`sessionStorage` forbidden.
5. Disabling submit buttons on empty/invalid form input forbidden (disable only while `busy`).
