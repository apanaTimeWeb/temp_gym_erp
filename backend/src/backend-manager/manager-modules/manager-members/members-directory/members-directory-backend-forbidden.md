# Forbidden Rules — `manager-members/members-directory`

1. **Plaintext Aadhaar (Rule 53):** Never store, log, return, audit, or persist plaintext Aadhaar in `idempotency_keys`, `events_outbox`, `audit_logs`, JSON responses, or RAG Markdown. Always encrypt via `AesEncryptionService.encrypt()`.
2. **Client-Trusted Pricing (Rule 109):** Never trust client `totalAmount`; always compute plan charges server-side from `TENANT_DB.membership_plans` in integer minor units.
3. **Duplicate DDL / Ownership Violations (Rule 39A):** Zero entities/migrations inside `manager-members/members-directory`.
4. **Unscoped Queries / Cross-Branch Leaks (Rules 0G, 20):** Every query/mutation binds `gym_id`, `branch_id` (or `primary_branch_id` for `staff`), and `deleted_at IS NULL`.
5. **Route Shadowing:** Static routes (`/stats`, `/export`, `/plans`, `/trainers`, `/diet-plans`, `/workouts`) MUST precede `/:id`.
6. **Hard-Delete / Missing Idempotency (Rules 103, 111):** Never hard-delete members; enforce `@Idempotent()` UUIDv4 on all 7 mutations.
7. **Sibling Imports / Barrels (Rules 0A.2, 84):** Zero sibling imports and zero `index.ts` barrel files.
