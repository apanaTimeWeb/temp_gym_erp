---
feature: "billing-subscription-invoices"
owner_role: "admin"
domain: "admin-billing"
api_version: "v1"
route_prefix: "/api/v1/admin/subscriptions/fetchInvoices"
db_target: "MASTER_DB"
owned_tables: []
read_only_tables:
  - "platform_saas_invoices"
  - "platform_saas_subscriptions"
  - "platform_saas_plans"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 11
external_dependency_slots_used: 3
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-29"
---

# Billing Subscription Invoices — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Read-only submodule serving paginated SaaS billing invoice history for the caller gym from `MASTER_DB` via `GET /api/v1/admin/subscriptions/fetchInvoices`. Excludes pre-split sibling routes (payment methods, plans, overview, mutations).

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/subscriptions/fetchInvoices` | `QueryController.fetchInvoices` | Not required | `TIER_2_STANDARD_CRUD` |

## 3. Permissions and Role Rules
`@Roles(UserRole.ADMIN)` on `QueryController`; missing actor throws `401 SUB_INVOICES.AUTH.UNAUTHENTICATED`.

## 4. Multi-Tenancy & Database Isolation
Explicitly routes to `MASTER_DB` via `MasterDataSourceProvider` and predicates every query on verified JWT `gym_id` (`TenantContextService.getGymId()`) and `deleted_at IS NULL`.

## 5. Owned Schema & Migrations
Zero owned tables or migrations (read-only consumer of `MASTER_DB.platform_saas_{invoices,subscriptions,plans}` owned by `backend-superadmin`).

## 6. Same-DB Read-Only Joins
`LEFT JOIN platform_saas_subscriptions` (with `s.gym_id = i.gym_id`) and `LEFT JOIN platform_saas_plans` inside `MASTER_DB` only.

## 7. Monetary Scope (Rule 109)
Exposes exact `BIGINT` minor-unit strings (`amountMinor`, `subtotalMinor`, `discountMinor`, `taxMinor`), integer minor `amount`/`taxAmount`, and ISO-4217 `currency`. Zero monetary floats.

## 8. Concurrency & Atomicity
Strictly read-only GET endpoint; zero DB writes or locks.

## 9. Idempotency Contract (Rule 103)
Read-only GET endpoint; Rule 103 excludes GET from `Idempotency-Key`.

## 10. Events & Transactional Outbox (Rule 50)
`emittedEvents: []`, `consumedEvents: []`.

## 11. Caching & Invalidation (Rule 106)
Tenant-scoped Redis cache keys (`admin_sub_invoices:{gymId}:list:{status}:{page}:{limit}`, 45s TTL).

## 12. Timestamp Semantics (Rule 118)
UTC `timestamptz` columns (`issued_at`, `due_at`, `paid_at`, `created_at`) serialized as ISO-8601 strings.

## 13. Security & Private PDF Storage (Rule 32 & 35)
Never exposes raw `pdf_object_key` or fake `data:application/pdf;base64,...` URLs; returns `pdfUrl: null` and `hasPdf: boolean`. Parameterized SQL, `statement_timeout` enforced & reset, zero raw SQL leaks.

## 14. Validation
`class-validator` + `class-transformer` validate `page`, `limit (1..100)`, `status`, and `format (json|rag)`.

## 15. Error Handling & Envelope
Standard `ApiResponse<T>` / `ApiError` with stable `SUB_INVOICES.*` codes (`400`/`401`/`500`) plus `?format=rag` Markdown projection.

## 16. Localization (EN / HI)
`subscription-invoices-locales/{en,hi}/admin-billing-subscription-invoices-{messages,errors}.json` — 1:1 parity verified by contract spec and `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_billing/billing_subscription_invoices`).
2. Entity/lifecycle: read-only `MASTER_DB` invoice history view (`0` owned tables).
3. Prod `.ts` source files: `11` (within `5–20` target).
4. Standalone tests: 2 Jest specs, 8-state catalog, 3-slot DI harness, repeat-safe seed helper.
5. DI/sibling isolation: zero sibling imports; `3/7` core slots.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Mounted in `AdminBillingModule` -> `BackendAdminModule`; 1 SLA entry in `endpoint-sla.registry.ts`.

## 19. Frontend Contract Parity & FCRs
Logged `FCR-097..100` (`/api/v1` prefix, canonical `SCREAMING_SNAKE_CASE` enums, minor units + ISO-4217 `currency` & no fake base64 PDF URL, remove pre-split sibling routes from leaf).

## 20. Test Coverage & Verification Evidence
Unit + contract specs (`2/2` suites, `5/5` tests passed), 8-state catalog, 3-slot DI harness, repeat-safe seed, `type-check=0`, scoped `eslint=0`, `build=0`, `test:sql-parity=0` (`102` migrations / `101` entity files / `97` tables), `test:encoding=0` (`2269` UTF-8 files), `locales:merge=0` (`108` EN + `108` HI), and disposable PostgreSQL `MASTER_DB` proof (`MASTER_MIGRATIONS_RUN=38`, `ALL_A=2`, `PAID_A=1`, `ALL_B=1`, `total_minor="499900"`, `plan_name="Growth Plan"`, `billing_cycle="MONTHLY"`, `has_pdf=true`, `pdf_object_key` withheld, `PG_VERIFY_SUB_INVOICES_OK=true`, `CLEANED_DISPOSABLE_DBS=true`). Zero Selenium / backend E2E / HTTP API testing per user rule.

## 21. Known Environment Caveats
Local Redis (`6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip host-deferred.

## 22. Version History
- `2026-12-29` — Unit 5 combined FE+BE audit & repair: added `SUB_INVOICES_PAGINATION.MAX_PAGE = 10_000` + `@Max` on `ListSubscriptionInvoicesQueryDto.page` (OFFSET DoS guard) + `class-validator` regression test; replaced raw HTTP status literals with `HttpStatus.*` in `query.controller.ts` and `mock-scenarios.ts`; re-verified exact `read.repository.ts` SQL against disposable `smart_gym_master_audit_disposable` PG 19 inside `BEGIN ... ROLLBACK` (`enumLabels=["DRAFT","ISSUED","PAID","OVERDUE","VOID","FAILED"]`, `invoiceColumns=25`, `totalAllA=2`, `totalPaidA=1`, `crossTenantLeakCount=0`, `a1.total_minor="499900"`, `a1.currency="INR"`, `a1.plan_name="Growth Audit Plan"`, `a1.billing_cycle="MONTHLY"`, `a1.has_pdf=true`, `leaked_pdf_object_key=false`, `a2.currency="USD"`, `a2.has_pdf=false`).
- `2026-12-24` — Unit 25 implemented and verified against disposable PostgreSQL `MASTER_DB` (`38` master migrations).
