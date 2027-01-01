---
feature: "billing-subscription-payment-methods"
owner_role: "admin"
domain: "admin-billing"
api_version: "v1"
route_prefix: "/api/v1/admin/subscriptions"
db_target: "TENANT_DB"
owned_tables:
  - "tenant_payment_methods"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 19
external_dependency_slots_used: 5
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-29"
---

# Billing Subscription Payment Methods — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Manages tokenized SaaS billing payment methods for the authenticated gym: listing masked methods, atomically switching the active default method, and soft-deleting non-default methods. Pre-split sibling subscription routes (`/fetchSubscription`, `/fetchPlans`, `/fetchInvoices`, `/fetchKPIs`, `/upgradePlan`, `/toggleAutoRenew`) belong to sibling `admin-billing/*` submodules and are intentionally excluded.

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/subscriptions/fetchPaymentMethods` | `QueryController.fetchPaymentMethods` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |
| `POST` | `/api/v1/admin/subscriptions/setDefaultPaymentMethod` | `CommandController.setDefaultPaymentMethod` | UUIDv4 Key | `TIER_2_STANDARD_CRUD` (200ms) |
| `DELETE` | `/api/v1/admin/subscriptions/removePaymentMethod` | `CommandController.removePaymentMethod` | UUIDv4 Key | `TIER_2_STANDARD_CRUD` (200ms) |

## 3. Permissions and Role Rules
`@Roles(UserRole.ADMIN)` on both controllers; missing actor context throws `401 PAYMENT_METHODS.AUTH.UNAUTHENTICATED`.

## 4. Multi-Tenancy & Database Isolation
`gymId` comes strictly from verified `TenantContextService.getGymId()`. Client `gymId` is never accepted or exposed.

## 5. Owned Schema & Migrations
- Base migration (unchanged): `1766478780000-AdminBillingPayMethods-CreatePayMethodsTable.ts` (`UQ_tenant_pm_token_active`).
- Forward additive migration: `1766481240000-AdminBillingPayMethods-AddMethodTypeAndDisplayColumns.ts` (`tenant_pm_type_enum`, 5 display columns, 5 CHECK constraints, `UQ_tenant_pm_default_active`, `IDX_tenant_pm_gym_default_created`).
- Entity `TenantPaymentMethodEntity` registered in `tenant-entities.registry.ts:79`.

## 6. Same-DB Read-Only Guards
Self-contained on `TENANT_DB.tenant_payment_methods`; zero sibling table reads or writes.

## 7. Multi-Currency Monetary Contract (Rule 109)
Not applicable (`—`): stores tokenized payment method metadata only (zero monetary amount columns).

## 8. Concurrency & Atomicity (UnitOfWork)
Both mutations lock all active payment method rows for `gym_id` in ascending `id` order (`FOR UPDATE`) inside `UnitOfWorkService.execute()`, guaranteeing deadlock-free single-default transitions: clearing existing default flag(s) before promoting target (`UQ_tenant_pm_default_active`) and committing mutation + PCI-redacted `audit_logs` + `events_outbox` atomically.

## 9. Idempotency Contract (Rule 103)
Both mutations enforce UUIDv4 `Idempotency-Key` via `IdempotencyService.executeOnce()` backed by `TENANT_DB.idempotency_keys` (`X-Cache: IDEMPOTENCY_HIT` on replay, `409` on payload mismatch). Promoting the already-default method is a safe `200 OK` no-op. GET exempt.

## 10. Events & Outbox (Rule 50)
Registered in `EVENT_REGISTRY.ADMIN`: `BILLING.PAYMENT_METHOD.DEFAULT_SET`, `BILLING.PAYMENT_METHOD.REMOVED`.

## 11. Caching & Invalidation (Rule 106)
Scoped cache key `cache:admin-billing-payment-methods:{gymId}:list`, TTL `60s`, invalidated strictly inside `session.onAfterCommit(...)`.

## 12. Analytics Metric Provenance (Rule 118)
Operational registry only; soft-delete preserves historical audit references.

## 13. Security & PCI Data Minimization (Rule 35)
- Zero raw PAN, CVV, or bank credentials stored.
- `gateway_token_id` is omitted from SQL `SELECT`, public DTOs, logs, audit rows, and outbox payloads.
- UPI identifiers are masked (`maskPaymentUpiIdentifier`), and `last4` is validated against `/^[0-9]{4}$/`.
- Zero raw SQL/exception leaks.

## 14. Validation & Sorting
`class-validator` + `class-transformer` enforce RFC UUID `id` on both mutations and `?format={json|rag}` on GET. Reads sort deterministically by `is_default DESC, created_at DESC, id ASC`.

## 15. Error Handling & Envelope
Standard `ApiResponse<T>` / `ApiError` with stable `PAYMENT_METHODS.*` codes (`409 PAYMENT_METHODS.METHOD.IS_DEFAULT` when attempting to remove the active default method).

## 16. Localization (EN / HI)
`subscription-payment-methods-locales/{en,hi}/admin-billing-subscription-payment-methods-{messages,errors}.json` — 1:1 parity verified by contract spec & `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_billing/billing_subscription_payment_methods`).
2. Entity/lifecycle: 1 owned table (`TENANT_DB.tenant_payment_methods`).
3. Prod `.ts` source files: `19` (within `5–20` target).
4. Standalone tests: 2 Jest specs, 8-state fixture catalog, DI harness, repeat-safe seed.
5. DI/sibling isolation: zero sibling imports; `5/7` core slots.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Mounted in `AdminBillingModule`; migration `1766481240000` (#51) in `tenant-runtime-migrations.registry.ts`; 3 SLA entries; 2 events in `EVENT_REGISTRY.ADMIN`.

## 19. Frontend Contract Parity & FCRs
Logged `FCR-033..FCR-036` (`/api/v1` prefix, `CARD|UPI|NETBANKING` enum casing, RFC UUID mock IDs, cleanup of bundled sibling subscription endpoints in FE leaf).

## 20. Test Coverage & Verification Evidence
Unit + contract specs, 8-state catalog, harness, repeat-safe seed, and disposable PostgreSQL proof (51 migrations, 16 cols, 5 CHECKs, 4 indexes incl. `UQ_tenant_pm_default_active`, `dupToken23505`, `dupDefault23505`, `badLast423514`, `badMonth23514`, `badYear23514`, zero `gateway_token_id` leak in reads/audit/outbox, A/B isolation, atomic default switch, remove-default guard, soft-delete, PG idempotency replay/`409`).

## 21. Known Environment Caveats
Local Redis (`6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip remains host-deferred.

## 22. Version History
- `2026-12-29` — Unit 6 combined FE+BE audit & repair: added explicit `deletedAt: IsNull()` filter to `lockAllActiveByGym` in `write.repository.ts`; replaced raw HTTP status literals with `HttpStatus.*` in `mock-scenarios.ts` and `service.spec.ts`; re-verified live `tenant_payment_methods` schema, constraints & atomic transitions on disposable `smart_gym_tenant_audit_disposable` PG 19 inside `BEGIN ... ROLLBACK` (`columns=16`, `checks=5`, `indexes=4`, `dupTokenCode=23505`, `dupDefaultCode=23505`, `badLast4Code=23514`, `badMonthCode=23514`, `readACount=2`, `leakedGatewayToken=false`, `promotedCount=1`, `deleteActiveDefaultBlocked=true`, `crossTenantUpdated=0`, `softDeletedNonDefault=1`).
- `2026-12-23` — Unit 9 implemented, wired, and verified against disposable PostgreSQL (`51` tenant migrations).
