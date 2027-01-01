# affiliates-management — Backend Forbidden Rules

1. NEVER import sibling `affiliates-payout-history` services, entities, repositories, DTOs, helpers, or migrations.
2. NEVER expose decrypted bank/UPI payout details (`payout_details_encrypted`) in API responses, `idempotency_keys`, `events_outbox`, `audit_logs`, RAG output, or logs.
3. NEVER store plaintext bank details or unhashed secrets in `idempotency_keys.request_hash` or `response_body`.
4. NEVER overwrite existing `payout_details_encrypted` when `PATCH /:id` receives `""` or a `****`-prefixed sentinel string.
5. NEVER allow floating-point monetary arithmetic; store `commission_earned_minor` and `pending_payout_minor` as `BIGINT` minor units and `commission_bps` as integer basis points (`0..10000`).
6. NEVER rewrite applied migration `1766477500000-SuperadminAffiliates-CreateAffiliatesTable.ts`; use forward additive migrations only.
7. NEVER allow commission payout without `SELECT ... FOR UPDATE` row lock, `> 0` check, and `<= PAYOUT_TABLE_INT4_MAX` guard.
8. NEVER add `exports:` to `AffiliatesManagementModule` or `SuperadminAffiliatesModule`, or call `forRoot()` / `forRootAsync()`.
9. NEVER swallow database or decryption errors silently or fake empty/zero success on DB failure.
10. NEVER emit `statusCode` inside `2xx` `ApiSuccess<T>` envelopes.
