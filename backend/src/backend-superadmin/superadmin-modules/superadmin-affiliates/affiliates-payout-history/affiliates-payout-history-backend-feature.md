---
role: superadmin
domain: superadmin-affiliates
submodule: affiliates-payout-history
route_prefix: /api/v1/superadmin/affiliates/payout-history
database: MASTER_DB
owned_tables:
  - platform_affiliate_payouts
external_dependency_budget: 4/7
status: IMPLEMENTED_AND_VERIFIED_WITH_LIVE_PG
---

# affiliates-payout-history — Backend Feature Specification

## 1. Identity & Ownership

- Role: `backend-superadmin`, Domain: `superadmin-affiliates`, Submodule: `affiliates-payout-history`.
- Paired frontend: `frontend/src/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history`.

## 2. Business Scope

Provides a read-only paginated audit ledger of platform affiliate commission payouts with search, status filter, allowlisted sorting, and RAG markdown projection.

## 3. Strict 1:1 Route Ownership

Owns strictly `GET /api/v1/superadmin/affiliates/payout-history`. Registered in `SuperadminAffiliatesModule` **before** `AffiliatesManagementModule` so static `/payout-history` never collides with parameterized `/:id`.

## 4. Architecture & Layering

Thin `SuperadminAffiliatesPayoutHistoryQueryController` -> `SuperadminAffiliatesPayoutHistoryQueryService` -> `SuperadminAffiliatesPayoutHistoryReadRepository` -> `SuperadminAffiliatesPayoutHistoryMapper` + RAG mapper.

## 5. Module Isolation & Rule 0I 5-Gate Assessment

- Route/tab: Yes (`affiliates_payout_history`).
- Lifecycle: Cohesive read-only `platform_affiliate_payouts` audit ledger.
- Source file count: `14` TS source files (excluding tests/contracts/docs/locales), within Goldilocks `5–20` target — **NO SPLIT**.
- Standalone tests: Yes (`unit`, `integration`, `harness`, `fixtures`).
- DI isolation: Zero sibling TS imports, zero `exports:`.

## 6. Database Schema & Migrations

Owns `MASTER_DB.platform_affiliate_payouts` via applied `1766477560000` (untouched) plus forward additive `1766478400000` (widens `amount_minor` to `BIGINT`, adds `plat_aff_pay_method_enum` + `method` column default `'BANK_TRANSFER'`, `CHK_plat_aff_pay_curr_len`, `IDX_plat_aff_pay_status_paid`, `IDX_plat_aff_pay_ref_active`).

## 7. Security & RBAC

`@Roles(UserRole.SUPERADMIN)` + global JWT guard + explicit `actor` check (`401`). Client headers never determine scope.

## 8. PII Masking & Privacy

Exposes audit references and partner display names only; zero decrypted bank/UPI fields or emails are queried or returned.

## 9. Validation & Query Safety

`class-validator` DTO enforces `page >= 1`, `limit 1..100`, allowlisted `status` & `sortBy`, and `forbidNonWhitelisted`.

## 10. Error Handling & Envelope

Typed exceptions using `ERROR_CATEGORIES.*`, `errorCode`, `messageKey`, and `requestId`. Success responses omit `statusCode`.

## 11. Pagination, Filtering & Sorting

Escaped `ILIKE` search across `a.name`, `p.affiliate_id::text`, and `p.reference_code`; status mapping (`COMPLETED` -> `'PAID'`, `PENDING` -> non-`'PAID'`); allowlisted sort expressions with `p.id ASC` tie-breaker; canonical `PaginationMeta`.

## 12. RAG Projection (Rule 117)

Supports `?format=rag` via local `mapPayoutHistoryListToRag` with zero bank PII.

## 13. Same-DB Read-Only Join Contract

Uses authorized same-DB `LEFT JOIN "platform_affiliates" a ON a."id" = p."affiliate_id"` without excluding soft-deleted partners so financial history stays intact (`'Deleted Partner'` fallback if null).

## 14. Idempotency Classification (Rule 103)

Read-only `GET` endpoint; `Idempotency-Key` intentionally NOT required (verified by contract test).

## 15. Monetary Precision (Rule 122)

`amount_minor` upgraded from `integer` to `BIGINT` (`> 2_147_483_647` supported and verified in PG 19). Unit 03's int4 guard can be lifted when Unit 03 is revisited.

## 16. Events & Outbox

Read-only submodule; emits/consumes `0` events currently.

## 17. Cross-Sibling Dependency Contract

Zero TS imports from `affiliates-management`; `platform_affiliate_payouts` receives atomic `PAID` inserts from Unit 03's same-DB SQL workflow contract.

## 18. Localization (Rule 107)

`payout-history-locales/{en,hi}/superadmin-affiliates-payout-history-messages.json` provide 100% EN/HI key parity.

## 19. Host Core Budget (Rule 0A.2)

`4 / 7` approved slots recorded in `contracts/required-core-contracts.json`.

## 20. Standalone Tests & 8-State Mocks

Includes `ACTIVE`, `EMPTY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVER_500`, `TIMEOUT` scenarios, DI harness, seed blueprint, unit spec, and contract spec (incl. route-order check).

## 21. Verification Evidence

Verified with static isolation audit, `type-check`, `build`, `lint`, `format:check`, `test:sql-parity`, `test:encoding`, `locales:merge`, `jest --runInBand`, FE Vitest/ESLint, and live disposable PostgreSQL 19 proof. Redis remains disabled locally (`REDIS_ENABLED=false`).

## 22. Known Constraints & Follow-Up

FE `AffiliatePayoutStatusSchema` supports `PENDING | COMPLETED` only; `PROCESSING`/`FAILED` currently project to `PENDING` pending product decision. Unit 03's `PAYOUT_TABLE_INT4_MAX` guard may be removed in a future Unit 03 pass now that `amount_minor` is `BIGINT`.
