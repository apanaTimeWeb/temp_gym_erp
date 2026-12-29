---
module_id: admin-billing/billing-usage-analytics
role: admin
domain: admin-billing
status: verified_offline_and_pg
db_ownership: consumer_read_master_and_tenant_workflow_write_master
migrations_added: 0
external_dependency_budget: 7
external_dependencies_used: 6
emitted_events:
  - BILLING.USAGE.UPGRADE_REQUESTED
routes:
  - GET /api/v1/admin/usage
  - POST /api/v1/admin/usage/upgrade-request
mock_scenarios_count: 8
last_updated: 2026-12-29
---

# `admin-billing/billing-usage-analytics` — Backend Feature Spec

## 1. Purpose & Ownership
Delivers tenant-scoped metered SaaS usage analytics and plan upgrade requests for Gym Admins (`7/7` submodule of `admin-billing`). Strict 1:1 ownership with zero sibling module imports or proxies.

## 2. Database Separation (`MASTER_DB` vs `TENANT_DB`)
- **`MASTER_DB` read-only:** `platform_saas_subscriptions`, `platform_saas_plans`, `platform_usage_meters` (30-day window).
- **`TENANT_DB` read-only:** `members` (`status = 'ACTIVE'::"members_status_enum"`), `staff` (`status = 'ACTIVE'::"staff_status_enum"`), `branches`.
- **`MASTER_DB` transactional workflow write:** `platform_saas_plan_upgrade_requests` (`PENDING` insert) + `events_outbox` + `audit_logs`.
- **Schema migrations added:** `0` (all tables already owned by authoritative base/superadmin migrations).

## 3. Exact Routes & Verbs
| Method | Path | Controller | Status | Idempotent |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/admin/usage` | `AdminBillingUsageAnalyticsQueryController.fetchMyUsage` | `HttpStatus.OK` | No |
| `POST` | `/api/v1/admin/usage/upgrade-request` | `AdminBillingUsageAnalyticsCommandController.requestUpgrade` | `HttpStatus.CREATED` | Yes (UUIDv4) |

## 4. Auth, RBAC & Tenant Isolation
- Global `JwtAuthGuard` + `@Roles(UserRole.ADMIN)` + explicit `UsageUnauthenticatedException` guard check (`HttpStatus.UNAUTHORIZED`).
- Every SQL query scopes by `tenantContext.getGymId()` (`$1::uuid`). Cross-tenant data is unreachable.

## 5. Request Validation (DTOs)
- `UsageAnalyticsQueryDto`: optional `format` in `['json', 'rag']`.
- `RequestUsageUpgradeDto`: trimmed `planName` string (`1..24`), normalized in domain layer (`normalizeUsagePlanTier`) strictly to `STARTER | GROWTH | PRO | ENTERPRISE`.

## 6. Business Rules & Domain Helpers
- `normalizeUsagePlanTier(raw)`: accepts canonical uppercase or TitleCase aliases; rejects anything else with `USAGE.PLAN_TIER.INVALID` (`400`).
- `deriveUsagePlanTier(code)`: maps `plan_code` substring (`ENTERPRISE`, `PRO`, `GROWTH`, else `STARTER`).
- `toMinorString` / `toSafeMinorNumber`: `BIGINT`-safe string + safe integer mirror for backward display compatibility.
- `roundGb`: clamps negative/NaN values to `0` and rounds to 2 decimals.

## 7. Pricing & Precision (Rule 109)
- Returns `monthlyPriceMinor` (`BIGINT` string), `monthlyPrice` (safe integer mirror), and ISO-4217 `currency`. Zero server float math on money.
- Storage note: `MASTER_DB.platform_usage_meters.metric_value` is `bigint NOT NULL DEFAULT 0` (`CHK_plat_usage_val_nn`), so metered values arrive as non-negative integers; `roundGb` safely formats plan limits (`db_limit_gb`, `binary_limit_gb`) and totals.

## 8. Caching Strategy
- Redis tenant-versioned namespace `admin_usage_analytics:{gymId}:{ver}:usage`, TTL `45s`.
- `RedisCacheService.get<T>()` safely unwraps `CacheLookupResult<T>` (`status === 'HIT'`).
- `POST /upgrade-request` bumps `admin_usage_analytics:{gymId}:ver` strictly inside `session.onAfterCommit(...)`.

## 9. Idempotency & Concurrency (Rule 103)
- `POST /api/v1/admin/usage/upgrade-request` guarded by `@Idempotent()` + `IdempotencyService.executeOnce(...)` keyed on `POST:/api/v1/admin/usage/upgrade-request`.
- Replays return `X-Cache: IDEMPOTENCY_HIT` without creating duplicate upgrade rows.
- `findCurrentPlanIdLocked` executes `FOR UPDATE` on the active subscription row inside `UnitOfWork`.

## 10. Outbox Events & Audit Logs
- Emits `BILLING.USAGE.UPGRADE_REQUESTED` (`EVENT_REGISTRY.ADMIN.BILLING_USAGE_UPGRADE_REQUESTED`) to `events_outbox` (`status = PENDING`, UUID `correlation_id`).
- Writes `audit_logs` (`entity_type = 'PLATFORM_SAAS_PLAN_UPGRADE_REQUEST'`, `entity_id = upgradeRequestId` as `varchar`).

## 11. Local RAG Projection (Rule 117 & Gate 13)
- Dedicated self-contained mapper `usage-analytics-mappers/admin-billing-usage-analytics-rag.mapper.ts` renders `text/markdown; charset=utf-8` when `?format=rag`.

## 12. Error Taxonomy (Gate 7 `HttpStatus` Enums)
- `USAGE.AUTH.UNAUTHENTICATED` (`401`), `USAGE.PLAN_TIER.INVALID` (`400`), `USAGE.NOT_FOUND` (`404`), `USAGE.PLAN.NOT_FOUND` (`404`), `USAGE.PLAN.ALREADY_CURRENT` (`409`), `USAGE.UPGRADE.ALREADY_PENDING` (`409`), `USAGE.QUERY.FAILED` (`500`), `USAGE.MUTATION.FAILED` (`500`).

## 13. Timeouts & Resource Safety
- Every standalone `QueryRunner` read enforces `SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`, resets in `finally`, and releases the runner.

## 14. SLA Registry & Rate Limiting
- `GET /api/v1/admin/usage`: `TIER_3_COMPLEX_SYNC` (`500ms`), `AUTHENTICATED_READ`.
- `POST /api/v1/admin/usage/upgrade-request`: `TIER_2_STANDARD_CRUD` (`200ms`), `AUTHENTICATED_WRITE`, `idempotencyRequired: true`.

## 15. Internationalization (EN/HI Parity)
- Complete key parity between `usage-analytics-locales/en/` and `usage-analytics-locales/hi/` for both `messages` and `errors`.

## 16. Core Contract Budget (Gate 10)
- Uses `6 / 7` approved host infrastructure slots: `TenantContextService`, `MasterDataSourceProvider`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`.

## 17. Mock Scenario Catalog (Gate 9)
- Covers all 8 canonical states in `USAGE_ANALYTICS_MOCK_SCENARIOS`: `ACTIVE`, `EMPTY`, `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `TIMEOUT`, `SERVER_500`.

## 18. Security & Privacy Hygiene
- Zero raw stack/SQL leaks (`USAGE.QUERY.FAILED` / `USAGE.MUTATION.FAILED`).
- `Cache-Control: no-store` on `GET /api/v1/admin/usage`.
- Zero fake/placeholder `usageHistory` rows when `platform_usage_meters` is empty.

## 19. Frontend Contract Drift (`FCR-*`)
- `FCR-109`..`FCR-112` logged in `backend/FRONTEND_CHANGE_REQUIRED.md` (zero frontend files modified).

## 20. Verification Evidence (Dual Disposable PostgreSQL + Static + Unit)
- `PROD_TS_COUNT=15`, `HYGIENE_SIBLING=0`, `CONSOLE=0`, `ANY=0`, `RAW_HTTP=0`
- `npm run type-check` -> exit `0`
- Scoped `eslint` -> exit `0` (fixed 2 `import/order` items in controllers, re-verified)
- `npm run build` -> exit `0`
- `jest --runInBand src/backend-admin/admin-modules/admin-billing/billing-usage-analytics/` -> `2/2` suites, `7/7` tests passed
- `npm run test:sql-parity` -> `102` migrations / `101` entity files / `97` tables PASSED
- `npm run test:encoding` -> `2358` files clean UTF-8 without BOM
- `npm run locales:merge` -> `114` EN + `114` HI locale files merged
- Dual disposable PostgreSQL (`pg-verify-usage-analytics.js`): `MASTER_MIGRATIONS_RUN=38`, `TENANT_MIGRATIONS_RUN=65`, `SUB_OK=true`, `SUB_OTHER_NULL=true`, `METERS=3`, `ACTIVE_MEMBERS=1`, `STAFF=1`, `BRANCHES=1`, `PRO_MATCH=true`, `PEND_BEFORE=false`, `PEND_AFTER=true`, `OUTBOX=1`, `AUDIT=1`, `PG_VERIFY_USAGE_ANALYTICS_OK=true`, `CLEANED_DISPOSABLE_DBS=true`
- `FRONTEND_CLEAN=True`

## 21. Known Environment Limits
- Local Redis (`127.0.0.1:6379`) is offline (`REDIS_ENABLED=false`); live `backend-auth` JWT HTTP roundtrip is host-deferred.
- Selenium, backend E2E, and HTTP API tests are explicitly excluded per user instruction.

## 22. Rollback & Ownership Safety
- Additive module mounting only (`AdminBillingModule`). Zero edits to existing base migrations or sibling modules.
- `2026-12-29` — Unit 9 combined FE+BE audit & repair: replaced raw HTTP status literals with `HttpStatus.*` in `mock-scenarios.ts`; re-verified dual disposable PG 19 (`smart_gym_master_audit_disposable` + `smart_gym_tenant_audit_disposable`) inside `BEGIN ... ROLLBACK` (`subCurrency="INR"`, `subPriceMinor="499900"`, `meterCount=1`, `proTierMatched=true`, `pendingAfterInsert=true`, `tenantCounts={active_members:1,staff_count:1,branch_count:1}`).
