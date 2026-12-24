# Members Blacklist Management — Backend Forbidden Patterns

1. **No Direct Write to `TENANT_DB.members`:** Communicate member status changes via transactional outbox events only; Unit 5 owns `members`.
2. **No Tenant Override via Client `gymId`:** `gymId` query param is strictly a branch filter alias within verified JWT `TenantContext.getGymId()`.
3. **No Client-Authoritative Member PII:** `memberName`/`memberPhone`/`memberEmail` in `POST` body are never persisted as truth; read from `TENANT_DB.members`.
4. **No PII in Outbox Events, Audit Logs, Redis Keys, or RAG Responses:** Search text is SHA-256 hashed in cache keys; events carry IDs/scope/status only.
5. **No Duplicate Active Blacklist Rows:** Enforced by `UQ_mem_blacklist_mem_active` (`409`).
6. **No Mutation Without UUIDv4 `Idempotency-Key`:** All 4 write endpoints enforce Rule 103.
7. **No Pre-Commit Cache Invalidation:** Always use `session.onAfterCommit(...)`.
8. **No `forRoot()` / Barrels / Relative Imports / Sibling Business Imports / `any`.**
