# account-profile-overview — Forbidden Invariants

- Never import from sibling `account-security/`, `superadmin-gyms/`, `superadmin-team/`, or `backend-auth/`.
- Never alter `MASTER_DB.users` DDL or duplicate `AuthUserEntity` (owned by `backend-auth/auth-login`).
- Never select or return `password_hash` or `mfa_secret_encrypted`.
- Never return raw `email` or `phone` in RAG markdown projections (`Rule 117`).
- Never omit `Idempotency-Key` protection on `PATCH /superadmin/profile` or `POST /superadmin/export-data` (`Rule 103`).
- Never block `POST /superadmin/export-data` synchronously with file generation (`202 Accepted` + outbox only).
- Never add `exports: [...]` to `account-profile-overview.module.ts`.
- Never hardcode HTTP status numbers, relative imports, `index.ts` barrels, `process.env`, `console.log`, or `any`.
