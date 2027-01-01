---
feature: "finance-payments"
owner_role: "admin"
domain: "admin-finance"
api_version: "v1"
route_prefix: "/api/v1/admin/finance/payments"
db_target: "TENANT_DB"
owned_tables:
  - "payments"
  - "payment_refunds"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 16
external_dependency_slots_used: 3
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-29"
---

# Finance Payments — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Owns the authoritative `TENANT_DB.payments` and `TENANT_DB.payment_refunds` schema plus read-only HTTP query endpoints for paginated gym payments and per-member payment history. Sibling `GET /api/v1/admin/finance/summary` belongs strictly to `admin-finance/finance-summary` — zero route duplication.

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/finance/payments/fetchPayments` | `QueryController.fetchPayments` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |
| `GET` | `/api/v1/admin/finance/payments/member/:memberId` | `QueryController.fetchPaymentsByMember` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |
| `GET` | `/api/v1/admin/finance/payments` | `QueryController.fetchPaymentsRoot` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |

## 3. Permissions and Role Rules
`@Roles(UserRole.ADMIN)` on `AdminFinancePaymentsQueryController`; missing actor throws `401 PAYMENTS.AUTH.UNAUTHENTICATED`.

## 4. Multi-Tenancy & Database Isolation
`gymId` is sourced exclusively from verified `TenantContextService.getGymId()`. Optional `branchId` and path `:memberId` are validated as active rows inside `gym_id` (`404` on foreign or deleted IDs).

## 5. Owned Schema & Migrations
- Base migration (unchanged): `1766478960000-AdminFinancePayments-CreatePaymentTables.ts` (creates `payments`, `payment_refunds`, enums, and attaches deferred `FK_cpn_redemp_payments_pay_id` on `coupon_redemptions`).
- Forward additive migration: `1766481420000-AdminFinancePayments-AddInvoiceAndMetadataColumns.ts` (adds `invoice_number`, `receipt_number`, `gst_amount_minor`, `tax_rate_bps`, `discount_minor`, `coupon_code`, `hsn_code`, `notes`, `CHK_payments_currency_iso`, `CHK_payments_tax_meta_nn`, `CHK_pay_refunds_currency_iso`, `UQ_payments_invoice_active`, `IDX_payments_gym_method_status`, `IDX_payments_gym_member_dt`, `IDX_pay_refunds_rev_journal`).
- Both entities are already registered in `backend/src/database/tenant-entities.registry.ts:73-74`.

## 6. Same-DB Read-Only Joins
`AdminFinancePaymentsReadRepository` joins `members`, `member_subscriptions` + `membership_plans` (via `LATERAL ... LIMIT 1`), and `payment_refunds` (via `LATERAL ... LIMIT 1`) strictly within `p."gym_id"`. Zero N+1 queries, zero row multiplication, and zero sibling writes.

## 7. Multi-Currency Monetary & Tax BPS Contract (Rule 109)
- `amount_minor`, `fee_minor`, `gst_amount_minor`, `discount_minor` are non-negative integers paired with ISO-4217 uppercase 3-letter `currency` (CHECK enforced).
- `tax_rate_bps` is integer `0..10000` (CHECK enforced) projected alongside derived decimal `taxRate` (`bpsToPercent`).

## 8. Concurrency & Refund Traceability (Rule 119)
`payment_refunds.reversal_journal_id` is indexed (`IDX_pay_refunds_rev_journal`) and returned via `LATERAL` join for bidirectional traceability to immutable `ledger_entries` reversal journals. `CHK_pay_refunds_amt_pos` enforces `amount_minor > 0`. Partial unique index `UQ_payments_invoice_active` prevents duplicate active invoice numbers within a gym.

## 9. Idempotency Contract (Rule 103)
Not applicable (`—`): all 3 owned endpoints are read-only GET queries (exempt from `Idempotency-Key`).

## 10. Events & Outbox (Rule 50)
Read-only query surface; domain events are emitted by payment/refund write-owner modules.

## 11. Caching & Invalidation (Rule 106)
Scoped cache keys `cache:admin-finance-payments:{gymId}:list:{page}:{limit}:{branchId}:{method}:{status}:{sortKey}:{sortDir}:{sha256(search)}`, TTL `45s`.

## 12. Payment Methods, Statuses & `DUE` Filter (Rule 118)
- `payments_method_enum`: `CASH | UPI | CARD | BANK_TRANSFER | CHEQUE | ONLINE_GATEWAY`.
- `payments_status_enum`: `PENDING | PAID | COMPLETED | SETTLED | PARTIAL | FAILED | REVERSED | REFUNDED`.
- Query filter `status=DUE` maps cleanly to `p."status" IN ('PENDING', 'PARTIAL')`.
- Note: tenant-TZ `range`/`startDate`/`endDate` filtering in FE `useAdminFinancePaymentsLogic.ts` belongs strictly to `summaryQuery` (`admin-finance/finance-summary`).

## 13. Security, PII Masking & Sanitization (Rule 35)
Member `email` (`r***@example.com`) and `phone` (`••••••3210`) are masked in both JSON and `?format=rag` markdown projections. `ILIKE` search escapes `\`, `%`, `_` (`ESCAPE '\'`). `statement_timeout` is enforced and reset in `finally`. Raw SQL/DB errors are logged safely without leaking internal messages.

## 14. Validation & Sorting (Rule 94)
`class-validator` + `class-transformer` validate `page`, `limit`, `branchId`, `search`, `method`, `status`, `sortKey` (allowlisted via `PAYMENT_SORT_COLUMN_MAP`), `sortDir`, and `format`. `memberId` and non-`"ALL"` `branchId` enforce RFC UUID format (`400 PAYMENTS.ID.INVALID`).

## 15. Error Handling & Envelope
Standard `ApiResponse<T>` / `ApiError` with stable `PAYMENTS.*` codes (`UNAUTHENTICATED`, `INVALID_ID`, `MEMBER_NOT_FOUND`, `BRANCH_NOT_FOUND`, `QUERY_FAILED`).

## 16. Localization (EN / HI)
`payments-locales/{en,hi}/admin-finance-payments-{messages,errors}.json` — 1:1 parity verified by contract spec and `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_finance/finance_payments`).
2. Entity/lifecycle: 1 aggregate (`payments` + child `payment_refunds`).
3. Prod `.ts` source files: `16` (within `5–20` target).
4. Standalone tests: 2 Jest specs, 8-state fixture catalog, DI harness, repeat-safe payment/refund seed helper.
5. DI/sibling isolation: zero sibling imports; `3/7` core slots.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Mounted in `AdminFinanceModule` inside `BackendAdminModule`; migration `1766481420000` (#54) in `tenant-runtime-migrations.registry.ts`; 3 SLA entries in `endpoint-sla.registry.ts`.

## 19. Frontend Contract Parity & FCRs
Logged `FCR-045..FCR-048` (`/api/v1` prefix, `SCREAMING_SNAKE_CASE` `method`/`status`/`paymentMode` enums, consume `currency`/`*Minor`/`taxRateBps`/`reversalJournalId`/`hsnCode` + nullable `memberId`/masked email & phone, replace non-UUID mock IDs `p1`/`m1` + confirm `/admin/finance/summary` ownership).

## 20. Test Coverage & Verification Evidence
Unit + contract specs (2 suites, 9/9 tests passed), 8-state catalog, DI harness, repeat-safe seed helper, and disposable PostgreSQL proof (`54` tenant migrations, `payments` = `22` columns / `3` CHECK constraints / `5` indexes incl. `UQ_payments_invoice_active`, `payment_refunds` = `2` CHECK constraints / `2` indexes incl. `IDX_pay_refunds_rev_journal`, `DUP_INV_23505=true`, `BAD_CUR_23514=true`, `BAD_TAX_23514=true`, `BAD_REF_CUR_23514=true`, `LATERAL` active plan `'Gold Annual'` & latest refund `'Latest refund'` with `reversal_journal_id`, `status=DUE`, `LIKE %` escape, A/B tenant isolation, `existsActiveMember`, temp DB dropped cleanly).

## 21. Known Environment Caveats
Local Redis (`6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip remains host-deferred.

## 22. Version History
- `2026-12-23` — Unit 12 implemented, wired, and verified against disposable PostgreSQL (`54` tenant migrations).
- `2026-12-29` — Unit 17 combined parity pass: replaced raw HTTP status literals in `admin-finance-payments-mock-scenarios.ts` with `HttpStatus.*`, added `class-validator` DTO bounds/enum test in `admin-finance-payments.service.spec.ts`, and re-verified `payments` + `payment_refunds` schema, CHECKs, `LATERAL` refund/plan joins, `DUE` filter, and cross-tenant isolation on `smart_gym_tenant_audit_disposable`.
