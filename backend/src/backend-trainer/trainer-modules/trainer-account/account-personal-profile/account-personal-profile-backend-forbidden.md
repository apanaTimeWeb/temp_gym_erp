# Trainer Account Personal Profile — Forbidden Invariants & Anti-Patterns

1. **Never add password-change or session-revocation endpoints inside `account-personal-profile`.**
   Consequence: Breaks strict 1:1 submodule ownership with sibling `account-security`, duplicates credential-mutation logic, and widens the auth attack surface.
   Rule: 0A.1, 0A.2 #4, 38.

2. **Never import sibling sub-modules (`account-security`, `account-notifications`) or create `trainer-account/common/`.**
   Consequence: Introduces tight coupling and circular dependencies that break the autonomous sub-module ZIP guarantee.
   Rule: 0A.2 #3, 0A.2 #4, 8 Edge Case C.

3. **Never accept `email`, `role`, `id`, `gymId`, `branchId`, or `password` in `UpdateTrainerAccountPersonalProfileDto` or trust client headers for tenant routing.**
   Consequence: Enables privilege escalation, cross-tenant data tampering, and mass-assignment vulnerabilities.
   Rule: 0G, 37, 39.

4. **Never pass raw plaintext `accountNumber` or `upiId` into `IdempotencyService`, `events_outbox`, `audit_logs`, structured logs, JSON responses, or RAG markdown.**
   Consequence: Leaks sensitive banking PII across durable audit/event tables and HTTP/LLM responses, violating encryption-at-rest and privacy controls.
   Rule: 14, 30, 35, 53, 103, 117.

5. **Never add competing DDL migrations on `TENANT_DB.staff` or `MASTER_DB.users` inside this sub-module, and never span `MASTER_DB` + `TENANT_DB` in one `UnitOfWork`.**
   Consequence: Violates single authoritative table ownership and creates PostgreSQL-impossible distributed transaction failures.
   Rule: 8 Edge Case B, 39A, 39B.

6. **Never overwrite stored `bank_account_encrypted` or `upi_id_encrypted` when a client echoes back a masked value containing `*`.**
   Consequence: Corrupts valid trainer payout details whenever the trainer saves unrelated bio, name, or phone edits.
   Rule: 35, 53, 82A.

7. **Never use raw numeric HTTP statuses, `process.env`, `console.log`, barrel `index.ts` files, or unparameterized SQL interpolation.**
   Consequence: Causes silent status/auth bugs, config drift, secret leaks, circular imports, and SQL injection exposure.
   Rule: 9, 13, 14, 84, 92.
