# Forbidden Patterns & Architecture Boundaries: superadmin_account_security

The following patterns are permanently forbidden inside `src/app/frontend_superadmin/superadmin_account/account_security`:

1. **Cross-Submodule HTTP Coupling (Rule 11 P0):**
   - Adding non-security mutations or unrelated endpoints (e.g., `GET /api/v1/superadmin/profile`, `PATCH /api/v1/superadmin/profile`, `POST /api/v1/superadmin/export-data`, or billing/gym/team endpoints) into `SUPERADMIN_ACCOUNT_SECURITY_API`.
2. **Mock Fallbacks in Production Code (Gate 1):**
   - Returning fake profile or mock 2FA status when `apiFetch` fails or returns `!response.success`.
   - Hardcoding `/superadmin/...` or `/frontend_superadmin/...` strings outside `config/superadmin_account_security.url_config.ts`.
3. **Cross-Module Business Imports & Relative Imports (Gate 2):**
   - Importing files from `account_profile_overview` or any other sibling submodule/role.
   - Using relative imports (`./`, `../`) or barrel `index.ts` re-exports.
4. **Security & Privacy Violations (Gate 5):**
   - Storing passwords, auth tokens, or profile PII in `localStorage`, `sessionStorage`, Zustand, or URL query parameters.
   - Copying passwords to clipboard or logging password fields via `console.*` or `@/lib/logger`.
   - Disabling active 2FA without `useConfirm()` double confirmation (Rule 71).
5. **Form & Mutation Anti-Patterns (Gates 1 & 4):**
   - Calling `apiFetch` directly inside React components (must follow `Page -> Main -> Hooks -> API`).
   - Mutating `PATCH /password` or `PATCH /2fa` without `Idempotency-Key` header or discarding backend `validationErrors` / `res.message`.
   - Disabling primary submit buttons based on empty/invalid form fields rather than pending state only.
6. **Styling & Motion Violations (Gate 7):**
   - Hardcoded hex colors (`#...`), `rgb(...)`, inline `style={{}}`, opacity modifiers (`/10`, `/20`), arbitrary CSS var brackets (`bg-[var(--...)]`), or animations without `motion-safe:`.
7. **Package & TypeScript Violations (Gate 3):**
   - Any `: any`, `as any`, `@ts-ignore`, `@ts-nocheck`, `window.alert`, `window.confirm`, `moment`, `axios`, or `formik`.
