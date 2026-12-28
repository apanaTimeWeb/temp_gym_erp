# Forbidden Rules — `manager-dashboard/profile-and-security`

1. **Cross-DB Physical Joins / Transactions (Rules 39A, 39B, 8B):** Never join `MASTER_DB.users` with `TENANT_DB.branches` in SQL, and never span `MASTER_DB` and `TENANT_DB` inside one `UnitOfWorkService.execute()`.
2. **Duplicate DDL / Ownership Violations (Rule 39A):** Never create migrations or TypeORM entities for `users`, `auth_user_tenant_memberships`, `auth_device_sessions`, `auth_refresh_tokens`, `auth_push_devices`, or `branches` inside this submodule.
3. **Plaintext Passwords / Secret Leaks (Rules 35, 52, 103):** Never log, audit, emit, return, or store plaintext passwords or `password_hash` inside `idempotency_keys`, `events_outbox`, `audit_logs`, logs, or responses. Always store SHA-256 digests in idempotency fingerprints and hash passwords with `scrypt` + random 16-byte salt.
4. **Password Trimming / Mass Assignment (Rules 37, 46):** Never trim password fields, and never allow updating `email`, `role`, `is_active`, `mfa_*`, or another user's ID through `PATCH /api/v1/manager/profile`.
5. **Weak Error Handling / Unscoped Queries (Rules 0G, 11, 20):** Never swallow DB failures as empty strings/objects, never omit `(gym_id, branch_id OR NULL, role = 'MANAGER')` membership verification, and never skip constant-time verification (`timingSafeEqual`) or dummy-hash equalization.
6. **Raw PII in RAG / Audit Logs (Rules 30, 35, 117):** Never emit unmasked email or phone in `?format=rag` Markdown or `audit_logs`.
7. **Sibling Imports / Barrels (Rules 0A.2, 84):** Zero imports from `backend-auth`, `backend-superadmin`, `backend-admin`, or sibling `manager-*` submodules; zero `index.ts` barrel files.
