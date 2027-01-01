# login-credentials-and-demo-access — Forbidden Violations

## 1. Sibling Sub-Module Isolation Violations (P0 Architecture Failure)
- Importing from `auth-session` or `auth-logout` repositories/entities.

## 2. Shared Folder & DRY Violations (P0 Architecture Failure)
- Creating `common/`, `shared/`, or barrel `index.ts` files (`Rule 84`).

## 3. Multi-Tenancy & Security Violations (P0 Security Failure)
- Storing plaintext passwords or raw refresh tokens (`Rules 35, 52`).
- Storing raw email addresses in Redis lockout keys.
- Emitting `statusCode` on 2xx responses (breaks `AuthBackendLoginResponseSchema`).
