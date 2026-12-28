# account-security — Forbidden Invariants & Anti-Patterns

1. **Never import from sibling `account-profile-overview/`, `superadmin-gyms/`, `superadmin-team/`, or `backend-auth/`.**
   Consequence: Breaks autonomous ZIP portability and creates cross-module regression cascades.
   Rule: 0A.2, 0B, 0C (Sibling Isolation Firewall).

2. **Never route `account_security` FE reads through sibling `GET /api/v1/superadmin/profile` or duplicate `users`/`platform_superadmin_profiles` DDL.**
   Consequence: Violates strict 1:1 HTTP endpoint ownership and single table ownership.
   Rule: 0A.1, 38, 39A (Strict 1:1 Ownership & Single Table Owner).

3. **Never trim password inputs (`currentPassword`, `newPassword`, `password`).**
   Consequence: Silently mutates valid passphrases and causes false authentication rejections.
   Rule: 3 (DTO Validation Parity).

4. **Never store plaintext passwords, password hashes, or TOTP secrets in `idempotency_keys`, `events_outbox`, `audit_logs`, RAG output, or logs.**
   Consequence: Leaks credentials into audit/cache storage or LLM contexts.
   Rule: 14, 30, 35, 52, 117 (Secret Hygiene & PII Masking).

5. **Never invent a fake TOTP secret or QR verification endpoint without an authoritative frontend contract.**
   Consequence: Creates false security UX and unbacked auth surfaces.
   Rule: 67, 82A (Mutual Contract Freeze).

6. **Never omit `@Roles(UserRole.SUPERADMIN)`, `@Idempotent()`, or `extractReturningRows()` on mutations.**
   Consequence: Exposes privileged credential endpoints or bypasses `404` checks on TypeORM `[[], 0]` tuples.
   Rule: 41, 70, 83, 103.

7. **Never add `exports: [...]` to `account-security.module.ts` or hardcode HTTP status numbers, relative imports, `index.ts` barrels, `process.env`, `console.log`, or `any`.**
   Consequence: Leaks DI internals and violates mechanical CI/lint gates.
   Rule: 0A.2, 9, 10, 13, 14, 69, 84.
