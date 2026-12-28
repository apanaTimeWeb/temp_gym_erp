# account-profile-overview — Forbidden Invariants & Anti-Patterns

1. **Never import from sibling `account-security/`, `superadmin-gyms/`, `superadmin-team/`, or `backend-auth/`.**
   Consequence: Breaks autonomous ZIP portability and creates cross-module regression cascades.
   Rule: 0A.2, 0B, 0C (Sibling Isolation Firewall).

2. **Never alter `MASTER_DB.users` DDL or duplicate `AuthUserEntity` (owned exclusively by `backend-auth/auth-login`).**
   Consequence: Causes competing schema migrations and breaks single table ownership.
   Rule: 39A (Single Authoritative Table Ownership).

3. **Never select, log, or return `password_hash`, `mfa_secret_encrypted`, or raw phone/email values in `audit_logs` / RAG projections.**
   Consequence: Exposes credentials or PII to unauthorized consumers and LLM contexts.
   Rule: 14, 30, 35, 117 (PII Masking & Redacted Audit Trail).

4. **Never cast `manager.query('UPDATE ... RETURNING ...')` directly as `Row[]` without `extractReturningRows()`.**
   Consequence: TypeORM `pg` returns `[rows, affectedCount]` (`length === 2` even for `[[], 0]`), silently bypassing `404` checks on missing/deactivated users.
   Rule: 41, 70 (No Raw `any` / Normalized RETURNING Helper).

5. **Never omit `Idempotency-Key` protection on `PATCH /api/v1/superadmin/profile` or `POST /api/v1/superadmin/export-data`.**
   Consequence: Network retries can duplicate audit/export side effects or overwrite concurrent updates.
   Rule: 103 (Retry-Safe Mutation and Idempotency Contract).

6. **Never block `POST /api/v1/superadmin/export-data` synchronously with ZIP/CSV generation.**
   Consequence: Triggers HTTP 504 timeouts and exhausts Node/DB threads under load.
   Rule: 23, 59, 110 (`202 Accepted` + transactional outbox).

7. **Never add `exports: [...]` to `account-profile-overview.module.ts` or hardcode HTTP status numbers, relative imports, `index.ts` barrels, `process.env`, `console.log`, or `any`.**
   Consequence: Leaks DI internals and violates mechanical CI/lint gates.
   Rule: 0A.2, 9, 10, 13, 14, 69, 84.
