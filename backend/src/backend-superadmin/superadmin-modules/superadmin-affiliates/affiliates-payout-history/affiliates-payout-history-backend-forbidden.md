# affiliates-payout-history — Backend Forbidden Rules

1. NEVER import sibling `affiliates-management` services, entities, repositories, DTOs, or helpers.
2. NEVER register `AffiliatesPayoutHistoryModule` AFTER `AffiliatesManagementModule` in `SuperadminAffiliatesModule` (static `/payout-history` would be shadowed by parameterized `/:id`).
3. NEVER rewrite applied migration `1766477560000-SuperadminAffiliatePayouts-CreatePayoutsTable.ts`; use forward additive migrations only.
4. NEVER store payout amounts in `integer` or floating-point types; `amount_minor` MUST remain `BIGINT` minor units (`Rule 122`).
5. NEVER drop historical payout rows when the referenced affiliate is soft-deleted (`LEFT JOIN` without excluding `a.deleted_at`).
6. NEVER require `Idempotency-Key` on read-only `GET /superadmin/affiliates/payout-history` (`Rule 103`).
7. NEVER add `exports:` to `AffiliatesPayoutHistoryModule` or call `forRoot()` / `forRootAsync()`.
8. NEVER return `statusCode` inside `2xx` `ApiSuccess<T>` envelopes.
9. NEVER expose bank/UPI secrets or raw SQL errors in responses, RAG projections, or logs.
