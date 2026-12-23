# account-security — Forbidden Invariants

- Never import from sibling `account-profile-overview/`, `superadmin-gyms/`, `superadmin-team/`, or `backend-auth/`.
- Never duplicate `GET /api/v1/superadmin/profile` or any `users`/`platform_superadmin_profiles` ORM entity or migration (`Rule 39A`).
- Never trim password inputs (`currentPassword`, `newPassword`, `password`).
- Never store plaintext passwords, password hashes, or TOTP secrets in `idempotency_keys`, `events_outbox`, `audit_logs`, or logs (`Rules 35 & 52`).
- Never invent a fake TOTP secret or QR verification endpoint without an authoritative frontend contract.
- Never omit `@Roles(UserRole.SUPERADMIN)` or `@Idempotent()` protection (`Rules 83 & 103`).
- Never add `exports: [...]` to `account-security.module.ts`.
- Never hardcode HTTP status numbers, relative imports, `index.ts` barrels, `process.env`, `console.log`, or `any`.
