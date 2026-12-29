---
feature: "billing-subscription-plans"
owner_role: "admin"
domain: "admin-billing"
api_version: "v1"
route_prefix: "/api/v1/admin/subscriptions"
db_target: "MASTER_DB"
owned_tables: []
read_only_tables:
  - "platform_saas_plans"
  - "platform_saas_subscriptions"
workflow_write_tables:
  - "platform_saas_plan_upgrade_requests"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 15
external_dependency_slots_used: 5
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-29"
---

# Billing Subscription Plans — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Serves the active public SaaS plan catalog (`GET /fetchPlans`) flagged with caller gym's `isCurrent`, and submits durable `PENDING` plan upgrade requests (`POST /upgradePlan`) into `MASTER_DB.platform_saas_plan_upgrade_requests` without auto-activating unpaid subscriptions.

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/subscriptions/fetchPlans` | `QueryController.fetchPlans` | Not required | `TIER_2_STANDARD_CRUD` |
| `POST` | `/api/v1/admin/subscriptions/upgradePlan` | `CommandController.upgradePlan` | Required (`Idempotency-Key`, UUIDv4) | `TIER_2_STANDARD_CRUD` |

## 3. Permissions and Role Rules
`@Roles(UserRole.ADMIN)` on both controllers; missing actor throws `401 SUB_PLANS.AUTH.UNAUTHENTICATED`.

## 4. Multi-Tenancy & Database Isolation
Explicitly routes to `MASTER_DB` via `MasterDataSourceProvider`. Subscription lookup, locking, duplicate `PENDING` check, and upgrade request insert all scope strictly by verified JWT `gym_id`.

## 5. Owned Schema & Migrations
Zero duplicate DDL/entities owned. Consumes `MASTER_DB.platform_saas_{plans,subscriptions,plan_upgrade_requests}` owned by `backend-superadmin`.

## 6. Same-DB Read-Only Joins & Workflow Writes
Reads `platform_saas_plans` (`is_active = true`, `is_public = true`) and caller's active `platform_saas_subscriptions`; inserts durable `PENDING` rows into `platform_saas_plan_upgrade_requests`.

## 7. Monetary Scope (Rule 109)
Exposes exact `BIGINT` minor-unit strings (`monthlyPriceMinor`, `annualPriceMinor`, `setupFeeMinor`), integer minor `monthlyPrice`/`annualPrice`, and ISO-4217 `currency`. Zero monetary floats.

## 8. Concurrency & Atomicity
`UnitOfWorkService.execute` locks caller's active subscription row (`FOR UPDATE`), verifies target plan exists (`404`), blocks same current plan (`409`) and duplicate `PENDING` request (`409`), inserts upgrade request + `events_outbox` + `audit_logs`, and bumps Redis cache version `onAfterCommit`.

## 9. Idempotency Contract (Rule 103)
`@Idempotent()` + `IdempotencyService.executeOnce` on `POST /upgradePlan` returning `X-Cache: IDEMPOTENCY_HIT` on replay.

## 10. Events & Transactional Outbox (Rule 50)
- Emitted: `BILLING.SUBSCRIPTION.UPGRADE_REQUESTED` (`EVENT_REGISTRY.ADMIN.BILLING_SUBSCRIPTION_UPGRADE_REQUESTED`).

## 11. Caching & Invalidation (Rule 106)
Tenant-versioned Redis cache keys (`admin_sub_plans:{gymId}:{ver}:plans`, 45s TTL). Version bumped `onAfterCommit` on `upgradePlan`.

## 12. Timestamp Semantics (Rule 118)
UTC `timestamptz` audit/outbox/request timestamps stored in PostgreSQL.

## 13. Security & PII Rules (Rule 35)
Parameterized SQL, sanitized optional `note`, `statement_timeout` enforced & reset, zero raw SQL leaks.

## 14. Validation
`class-validator` + `class-transformer` validate `planId`, optional `note (<=500)`, and `format (json|rag)`.

## 15. Error Handling & Envelope
Standard `ApiResponse<T>` / `ApiError` with stable `SUB_PLANS.*` codes (`400`/`401`/`404`/`409`/`500`) plus `?format=rag` Markdown projection.

## 16. Localization (EN / HI)
`subscription-plans-locales/{en,hi}/admin-billing-subscription-plans-{messages,errors}.json` — 1:1 parity verified by contract spec and `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_billing/billing_subscription_plans`).
2. Entity/lifecycle: SaaS plan catalog & upgrade-request workflow (`2` routes).
3. Prod `.ts` source files: `15` (within `5–20` target; Rule 7 split into `read` & `write` repos).
4. Standalone tests: 2 Jest specs, 8-state catalog, 5-slot DI harness, repeat-safe seed helper.
5. DI/sibling isolation: zero sibling imports; `5/7` core slots.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Mounted in `AdminBillingModule` -> `BackendAdminModule`; 2 SLA entries in `endpoint-sla.registry.ts`; `BILLING.SUBSCRIPTION.UPGRADE_REQUESTED` in `event-registry.constants.ts`.

## 19. Frontend Contract Parity & FCRs
Logged `FCR-101..104` (`/api/v1` prefix, canonical `STARTER|GROWTH|PRO|ENTERPRISE` & `MONTHLY|ANNUAL` + minor units, UUID mock `planId`s, remove pre-split sibling routes from leaf).

## 20. Test Coverage & Verification Evidence
Unit + contract specs (`2/2` suites, `6/6` tests passed), 8-state catalog, 5-slot DI harness, repeat-safe seed, `type-check=0`, scoped `eslint=0`, `build=0`, `test:sql-parity=0` (`102` migrations / `101` entity files / `97` tables), `test:encoding=0` (`2299` UTF-8 files), `locales:merge=0` (`110` EN + `110` HI), and disposable PostgreSQL `MASTER_DB` proof (`MASTER_MIGRATIONS_RUN=38`, `PLANS=2`, `CURR=true`, `HIDDEN=false`, `PEND_BEFORE=false`, `PEND_AFTER=true`, `OUTBOX=1`, `AUDIT=1`, `PG_VERIFY_SUB_PLANS_OK=true`, `CLEANED_DISPOSABLE_DBS=true`). Zero Selenium / backend E2E / HTTP API testing per user rule.

## 21. Known Environment Caveats
Local Redis (`6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip host-deferred.

## 22. Version History
- `2026-12-29` — Unit 7 combined FE+BE audit & repair: replaced raw HTTP status literals with `HttpStatus.*` in `query.controller.ts` and `mock-scenarios.ts`; re-verified live `MASTER_DB` SQL (`platform_saas_plans`, `platform_saas_subscriptions`, `platform_saas_plan_upgrade_requests` incl. `FK_plat_upg_req_users_user_id`) on disposable `smart_gym_master_audit_disposable` PG 19 inside `BEGIN ... ROLLBACK` (`publicPlanCount=2`, `hiddenExcluded=true`, `currentPlanMatched=true`, `currencies=["INR","USD"]`, `pendingBefore=false`, `pendingAfter=true`, `crossTenantPendingLeak=false`).
- `2026-12-24` — Unit 26 implemented and verified against disposable PostgreSQL `MASTER_DB` (`38` master migrations).
