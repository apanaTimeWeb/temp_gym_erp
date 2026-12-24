# Forbidden Patterns — `admin-profile/profile-overview`

1. **No password/secret leaks:** Never select, return, cache, or log `password_hash`, `mfa_secret_encrypted`, or raw passwords.
2. **No plaintext password in idempotency payloads:** Always hash with SHA-256 before passing to `IdempotencyService`.
3. **No cross-DB physical FKs:** `MASTER_DB` (`users`) and `TENANT_DB` (`branches`) remain strictly logical UUID references.
4. **No missing session revocation:** Password rotation must revoke all other active `auth_device_sessions` atomically.
5. **No sibling coupling or duplicate DDL/migrations.**
6. **No raw HTTP status integers (Gate 7) or `Idempotency-Key` on GET (Rule 103).**
7. **No relative imports, barrel files, `any`, `@ts-ignore`, or `console.log`.**
