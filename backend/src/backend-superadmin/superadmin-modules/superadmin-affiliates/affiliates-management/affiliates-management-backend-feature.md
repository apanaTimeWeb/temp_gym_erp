---
role: superadmin
domain: superadmin-affiliates
submodule: affiliates-management
route_prefix: /api/v1/superadmin/affiliates
database: MASTER_DB
owned_tables:
  - platform_affiliates
external_dependency_budget: 7/7
status: IMPLEMENTED_AND_VERIFIED_OFFLINE
---

# affiliates-management — Backend Feature Specification

## 1. Identity & Ownership

- Role: `backend-superadmin`, Domain: `superadmin-affiliates`, Submodule: `affiliates-management`.
- Paired frontend: `frontend/src/app/frontend_superadmin/superadmin_affiliates/affiliates_management`.

## 2. Business Scope

Manages platform referral affiliate partners: filtered/paginated directory listing, detail retrieval, partner creation, partial profile editing, `ACTIVE`/`INACTIVE` status toggle, soft deletion, and atomic pending commission payout disbursement.

## 3. Strict 1:1 Route Ownership

Owns `/api/v1/superadmin/affiliates` (`GET`, `POST`) and `/api/v1/superadmin/affiliates/:id` (`GET`, `PATCH`, `DELETE`), `/:id/status` (`PATCH`), and `/:id/pay` (`POST`). Payout history read route `/superadmin/affiliates/payout-history` remains owned by sibling `affiliates-payout-history`.

## 4. Architecture & Layering

Thin CQRS controllers -> `SuperadminAffiliatesManagementOrchestratorService` -> `CryptoService` + `ReadRepository`/`WriteRepository`/`PayoutRepository` -> `SuperadminAffiliatesMapper` + RAG mapper.

## 5. Module Isolation & Rule 0I 5-Gate Assessment

- Route/tab: Yes (`affiliates_management`).
- Lifecycle: Single `platform_affiliates` CRUD/status/disbursement lifecycle.
- Source file count: `BE_TOTAL=35`, `BE_TS_SRC=22` (excludes `management-tests`, `contracts`, docs, JSON locales). Within cohesive range (`< 25`) and single `platform_affiliates` lifecycle — **NO SPLIT** (payout history already split into `affiliates-payout-history`).
- Standalone tests: Yes (`management-tests/unit`, `management-tests/integration`, `management-tests/harness`).
- DI isolation: Zero sibling imports, zero `exports:`.

## 6. Database Schema & Migrations

Owns `MASTER_DB.platform_affiliates` via `1766477500000-SuperadminAffiliates-CreateAffiliatesTable.ts` (applied, untouched) and forward additive `1766478340000-SuperadminAffiliates-AddMissingFieldsAndInactiveStatus.ts` (adds `'INACTIVE'`, `phone`, `currency`, `total_referred`, `referral_count`, `commission_earned_minor BIGINT`, `pending_payout_minor BIGINT`, `payout_details_encrypted`, checks, `UQ_plat_aff_email_active`, `IDX_plat_aff_status_created`).

## 7. Security & RBAC

Both controllers enforce `@Roles(UserRole.SUPERADMIN)` with global JWT guard. Client headers/body never control tenant scope (`PLATFORM_SCOPED`).

## 8. Encryption & PII Masking (Rule 53)

Bank/UPI payout details are encrypted via host `AesEncryptionService` (AES-256-GCM) and decrypted only to produce `****XXXX` wire masks. Plaintext never enters `idempotency_keys`, `events_outbox`, `audit_logs`, RAG output, or logs.

## 9. Validation & Mass Assignment Protection

`class-validator` DTOs enforce field bounds, ISO-4217 currency regex, alphanumeric referral code, `commissionRate` `0..100`, `limit` `1..100`, and `whitelist` + `forbidNonWhitelisted`. Real UTC calendar dates enforced on `startDate`/`endDate`.

## 10. Error Handling & Envelope

Typed exceptions map to `ApiFailure` with `ERROR_CATEGORIES.*`, `errorCode`, `messageKey`, and `requestId`. Success responses omit `statusCode`.

## 11. Pagination, Filtering & Sorting

Server-side `ILIKE` search (escaped wildcards), `status` (`INACTIVE` matches `INACTIVE`/`PAUSED`/`BLOCKED`), inclusive UTC date bounds, allowlisted sort columns with `"id" ASC` tie-breaker, and canonical `PaginationMeta`.

## 12. RAG Projection (Rule 117)

`GET /` and `GET /:id` support `?format=rag` via local `mapAffiliateListToRag` / `mapAffiliateToRag` with masked email and zero bank details.

## 13. Concurrency & Locking (Rule 41)

`payPendingCommission()` executes `SELECT ... FOR UPDATE` inside `UnitOfWorkService`, validates `pending_payout_minor > 0` and `<= PAYOUT_TABLE_INT4_MAX`, zeroes balance via `extractReturningRows()`, and inserts `platform_affiliate_payouts` atomically.

## 14. Idempotency (Rule 103)

All 5 mutations require UUIDv4 `Idempotency-Key` scoped by `(actorId, 'PLATFORM_SCOPED', endpoint, key)`. Payout secrets are SHA-256 hashed prior to fingerprinting. Replays emit `X-Cache: IDEMPOTENCY_HIT`.

## 15. Monetary Precision (Rule 122)

All monetary balances are integer minor units (`BIGINT` on `platform_affiliates`), ISO-4217 `currency`, and integer `commission_bps` (`0..10000`). Zero floats persisted.

## 16. Transactional Outbox & Audit

Every write inserts a 3-part event into `events_outbox` and redacted metadata into `audit_logs` within the same PostgreSQL transaction.

## 17. Cross-Sibling Dependency Contract

Atomic payout writes `platform_affiliate_payouts` via local parameterized SQL without importing `affiliates-payout-history` TS/entity files.

## 18. Localization (Rule 107)

`management-locales/{en,hi}/superadmin-affiliates-management-messages.json` provide 100% EN/HI key parity.

## 19. Host Core Budget (Rule 0A.2)

`7 / 7` approved slots recorded in `contracts/required-core-contracts.json`.

## 20. Standalone Tests & 8-State Mocks

Includes `ACTIVE`, `EMPTY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVER_500`, `TIMEOUT` fixtures, DI harness, seed blueprint, unit spec, and contract spec.

## 21. Verification Evidence

Verified with static isolation audit (`SCANNED=28 ISSUES=0`), `type-check`, `build`, `lint`, `format:check`, `test:sql-parity` (`68` migs, `97` entities, `93` tables), `test:encoding` (`618` files), `locales:merge` (`13` en + `13` hi), `jest --runInBand` (`31/31` suites, `102/102` tests), FE Vitest (`18/18` files, `53/53` tests, exit `0`), FE ESLint (exit `0`), and live disposable PostgreSQL 19 proof (`26` migrations, `down/up` reversible, `PG_LIVE_PROOF=PASSED`). Redis remains disabled locally (`REDIS_ENABLED=false`).

## 22. Known Constraints & Verified Schema Note

Sibling migration `1766478400000-SuperadminAffiliatePayouts-UpgradeBigintAndAddMethodColumn.ts` already upgraded `platform_affiliate_payouts.amount_minor` to `BIGINT`. `PAYOUT_TABLE_INT4_MAX` (`2_147_483_647` minor units) remains enforced in `payout.repository.ts` as a conservative per-payout safety cap (`400 SUPERADMIN.AFFILIATE.PAYOUT_LIMIT_EXCEEDED`); raising it requires an explicit product/finance ceiling decision.
