---
role: admin
domain: admin-security
submodule: security-audit-logs-explorer
status: verified
version: 1.0.0
owned_routes:
  - GET /api/v1/admin/audit-logs
  - GET /api/v1/admin/audit-logs/kpis
  - GET /api/v1/admin/audit-logs/actors
  - GET /api/v1/admin/audit-logs/:id
db_scope: MASTER_DB
core_slots: 3/7
migrations_added: 0
---

# `security-audit-logs-explorer` — Backend Feature Specification

## 1. Purpose & Ownership
Provides gym-isolated, read-only exploration of immutable `MASTER_DB.audit_logs` (paginated list, KPIs, distinct actors, and deep-redacted detail view) for `frontend_admin/admin_security/security_audit_logs_explorer`.

## 2. Owned Route Matrix
- `GET /api/v1/admin/audit-logs` — `TIER_2_STANDARD_CRUD` (`200ms`), `idempotencyRequired: false`, `?page&limit&actor&action&entityType&entityId&from&to&format=json|rag`.
- `GET /api/v1/admin/audit-logs/kpis` — static route mounted before `:id`, `TIER_2_STANDARD_CRUD` (`200ms`).
- `GET /api/v1/admin/audit-logs/actors` — static route mounted before `:id`, `TIER_2_STANDARD_CRUD` (`200ms`).
- `GET /api/v1/admin/audit-logs/:id` — UUIDv4 param pipe, `TIER_2_STANDARD_CRUD` (`200ms`), deep-redacted `before`/`after`.

## 3. Auth & RBAC
- Protected by host `JwtAuthGuard` + `RolesGuard(UserRole.ADMIN)`.
- Explicit actor check -> `AuditLogsUnauthenticatedException` (`401`).
- Strict `gym_id = $1::uuid` predicate guarantees admins NEVER see cross-tenant or platform (`gym_id IS NULL`) audit records.

## 4. Database & Tables Read (`MASTER_DB`)
- `audit_logs` (immutable append-only table; owned by core entity `AuditLogEntity`, `0` new migrations).

## 5. Deep Redaction & Privacy (Rule 17 / Rule 35)
- `redactAuditSnapshot()` recursively redacts keys matching `password|passcode|token|secret|authorization|cookie|api_key|aadhaar|pan|ssn|card|cvv|otp|pin|salt|hash|private_key|email|phone` up to depth `6` -> `'[REDACTED]'` (and scrubs `Bearer ...` strings).
- `userAgent` omitted honestly because `audit_logs` has no `user_agent` column (`FCR-174`).

## 6. Deterministic Severity Classification
- Derived from `action` keyword (`HIGH | MEDIUM | LOW`, Rule 95 uppercase) consistently in both JS mapper and SQL KPI `criticalEvents` regex (`~*`).

## 7. Pagination & Filters
- Bounded `page` (`1..100000`), `limit` (`1..100`), returns `meta: { page, limit, total, totalPages, hasNextPage, hasPrevPage }`.
- Date range `from`/`to` validated (`from <= to`, max `366` days).
- Escaped parameterized `ILIKE` on `actor_id` and `action`.

## 8. Withheld Export
- Binary `/admin/audit-logs/export` is intentionally withheld here; routed via `FCR-173` to async `POST /api/v1/admin/data-export/requests`.

## 9. Caching Strategy
- Redis namespace `admin_security_audit_logs`, TTL `30s`, scoped per `gymId` + query filters / `kpis`.

## 10. RAG Projection (`?format=rag`)
- Local `formatAuditLogsAsRag()` emits redacted `text/markdown; charset=utf-8`.

## 11. Core Infrastructure Slots (`3/7`)
- `TenantContextService`, `MasterDataSourceProvider`, `RedisCacheService`.

## 12. Query Timeout & Resource Safety
- Explicit `QueryRunner` with `SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`, reset + release in `finally`.

## 13. Error Handling & `HttpStatus` Compliance
- Typed exceptions in `audit-logs-explorer-exceptions/` use `HttpStatus` enums exclusively (Gate 7).

## 14. DTO Validation
- `AuditLogsQueryDto` + `ParseUUIDPipe({ version: '4' })` returning `AUDIT_LOGS.ID.INVALID`.

## 15. Response Envelope
- List returns `{ success: true, message, data: AuditLogView[], meta, requestId }` matching FE `z.array(auditLogSchema)` 1:1.

## 16. Rate Limiting & SLA
- `@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)`; all 4 routes registered in `endpoint-sla.registry.ts`.

## 17. Localization (EN / HI)
- Nested EN/HI JSONs under `audit-logs-explorer-locales/{en,hi}/` with real Devanagari Hindi in `hi/`.

## 18. Standalone Contract & Mock Catalog
- `contracts/required-core-contracts.json`, type-only `contracts/core-contracts.stub.ts`, 8-state mock catalog.

## 19. Unit Tests & Disposable Seed
- 3-slot DI harness, repeat-safe `MASTER_DB` seed (including cross-tenant & `NULL`-gym platform rows), `service.spec.ts`, `contract.spec.ts`.

## 20. Verification Matrix
- `PROD_TS_COUNT=12`, hygiene `rel=0 any=0 log=0 sib=0 rawStatus=0 over400=0`.
- Bug caught & fixed: missing `await` on `masterDb.getDataSource()` -> fixed in read repository, `core-contracts.stub.ts`, and `pg-verify-audit-logs.js`.
- Re-verified clean sweep: `tc=0`, `el=0`, `bd=0`, `jt=0` (`2/2` suites, `6/6` tests), `sp=0` (`102` migrations / `101` entity files / `97` tables), `en=0` (`2843` clean UTF-8 files without BOM), `lm=0` (`148/148` EN & HI).
- Disposable `MASTER_DB` PG (`pg-verify-audit-logs.js`): `MASTER_MIGRATIONS_RUN=38`, `TOTAL_A=2`, `FILT_PERM=1`, `KPIS={"totalLogs":2,"actionsToday":1,"uniqueActors":2,"criticalEvents":1}`, `ACTORS=actor-alpha,actor-beta`, `TOP_SEV=HIGH`, `REDACT_OLD=[REDACTED]`, `REDACT_NEW=[REDACTED]`, `CROSS_NULL=true`, `PLAT_NULL=true`, `PG_VERIFY_AUDIT_LOGS_OK=true`, `CLEANED_DISPOSABLE_DBS=true`.
- `FRONTEND_CLEAN=True` (`FCR-171..174`). Zero Selenium/E2E/API testing per user rule.

## 21. Frontend Change Requests
- `FCR-171` (P0): Add `/api/v1` prefix to `ADMIN_SECURITY_AUDIT_LOGS_EXPLORER_API.{base,detail,kpis,actors}`.
- `FCR-172` (P1): Align `severity` enum to uppercase `HIGH|MEDIUM|LOW` (Rule 95) & consume `meta: PaginationMeta`.
- `FCR-173` (P2): Route CSV export to async `POST /api/v1/admin/data-export/requests`.
- `FCR-174` (P2): Handle redacted `before`/`after` values, absent `userAgent`, and optional `?format=rag`.

## 22. Known Deferred / Environment Limits
- Local Redis `6379` down (`REDIS_ENABLED=false`); live `backend-auth` JWT HTTP roundtrip & FE browser checks deferred per user rule.

## Unit 43 Combined Verification (2026-12-29)
- Hardened Redis cache key in `admin-security-audit-logs-explorer-query.service.ts` with `encodeURIComponent` + lowercase `actor`/`action` normalization to prevent delimiter collision and `ILIKE` case cache misses.
- Added `forbidNonWhitelisted` (`gymId` spoof) & `validateAuditDateBounds` (`from > to`, `>366` days) tests in `contract.spec.ts`.
- Verified live `smart_gym_master.audit_logs` (`13` exact columns matching `SELECT_COLS`), `totalA=2`, `escMatchCount=1`, `crossTenantOrPlatformLeaked=false` (`BEGIN ... ROLLBACK`).
