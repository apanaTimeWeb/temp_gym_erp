# team-management — Forbidden Violations

## 1. Sibling Sub-Module Isolation Violations (P0 Architecture Failure)
- Importing `backend-auth` entities or repositories.

## 2. Shared Folder & DRY Violations (P0 Architecture Failure)
- Creating `common/`, `shared/`, or barrel `index.ts` files (`Rule 84`).

## 3. Multi-Tenancy & Security Violations (P0 Security Failure)
- Auto-seeding fake admin users/passwords (`Rule 0G-B`).
- Accepting duplicate alert names in `PATCH /team/alerts`.
- Selecting `password_hash` or `mfa_secret_encrypted` in user queries.
