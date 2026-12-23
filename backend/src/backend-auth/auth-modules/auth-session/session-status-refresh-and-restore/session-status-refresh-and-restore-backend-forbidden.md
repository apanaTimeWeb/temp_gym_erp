# session-status-refresh-and-restore — Forbidden Violations

## 1. Sibling Sub-Module Isolation Violations (P0 Architecture Failure)
- Importing from `session-ghost-restoration`, `auth-login`, or `auth-logout`.

## 2. Shared Folder & DRY Violations (P0 Architecture Failure)
- Creating `common/`, `shared/`, or barrel `index.ts` files (`Rule 84`).

## 3. Multi-Tenancy & Security Violations (P0 Security Failure)
- Allowing reuse of an already-rotated refresh token without revoking the device session (`Rule 52`).
- Persisting raw refresh tokens in PostgreSQL.
- Re-enabling `/auth/set-cookie` instead of `410 Gone`.
