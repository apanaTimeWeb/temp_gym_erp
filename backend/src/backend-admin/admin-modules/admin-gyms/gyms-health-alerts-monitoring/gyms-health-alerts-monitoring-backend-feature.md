---
feature: "gyms-health-alerts-monitoring"
owner_role: "admin"
domain: "admin-gyms"
api_version: "v1"
route_prefix: "/api/v1/admin/gym-health-alerts"
db_target: "TENANT_DB"
owned_tables:
  - "gym_health_alerts"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 17
external_dependency_slots_used: 5
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-24"
---

# Gym Health Alerts Monitoring — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Owns `TENANT_DB.gym_health_alerts` and strictly 3 endpoints under `/api/v1/admin/gym-health-alerts`. Exposes active operational health alerts, severity KPIs, and idempotent dismiss (resolve) transitions. Does not mutate sibling tables.

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/gym-health-alerts` | `QueryController.fetchAlerts` | Not required | `TIER_2_STANDARD_CRUD` |
| `GET` | `/api/v1/admin/gym-health-alerts/summary` | `QueryController.fetchSummary` | Not required | `TIER_2_STANDARD_CRUD` |
| `POST` | `/api/v1/admin/gym-health-alerts/:id/dismiss` | `CommandController.dismissAlert` | Required (`Idempotency-Key`, UUIDv4) | `TIER_2_STANDARD_CRUD` |

## 3. Permissions and Role Rules
`@Roles(UserRole.ADMIN)` on both controllers; missing actor throws `401 HEALTH_ALERTS.AUTH.UNAUTHENTICATED`.

## 4. Multi-Tenancy & Database Isolation
`gymId` comes strictly from verified `TenantContextService.getGymId()`. Every read, summary, lock, and update scopes strictly by `gym_id` (plus optional `branch_id` filter on reads) and `deleted_at IS NULL`.

## 5. Owned Schema & Migrations
- Base migration (unchanged): `1766479620000-AdminGymsHealth-CreateHealthAlertsTable.ts`.
- Forward additive migration: `1766482080000-AdminGymsHealth-AddAlertMetadataAndConstraints.ts` (`alert_type`, `metric_label`, `threshold_label`, `action_key`, `detected_at`, `dismissed_by_user_id`, 3 CHECK constraints `CHK_health_alerts_title`/`CHK_health_alerts_type`/`CHK_health_alerts_resolved`, 2 gym-scoped indexes `IDX_health_alerts_gym_status_sev`/`IDX_health_alerts_gym_br_dt`).
- Registered at `backend/src/database/tenant-entities.registry.ts:97`.

## 6. Same-DB Read-Only Joins
Read-only INNER JOIN to `branches` strictly scoped by `b.gym_id = a.gym_id` and `b.deleted_at IS NULL` to populate `branchName`/`gymName`.

## 7. Monetary Scope (Rule 109)
Non-monetary module (zero currency/payment/ledger columns owned).

## 8. Concurrency & Atomicity
`UnitOfWorkService.execute` locks the row with `FOR UPDATE`, verifies status `<> RESOLVED` (`409`), transitions to `RESOLVED` with `resolved_at = now()` and `dismissed_by_user_id = actor.userId`, inserts `GYMS.HEALTH_ALERT.DISMISSED` outbox + `audit_logs`, and bumps tenant Redis cache version `onAfterCommit`.

## 9. Idempotency Contract (Rule 103)
`@Idempotent()` + `IdempotencyService.executeOnce` on `POST /:id/dismiss` returning `X-Cache: IDEMPOTENCY_HIT` on replay. GET endpoints do not require `Idempotency-Key`.

## 10. Events & Transactional Outbox (Rule 50)
- Emitted: `GYMS.HEALTH_ALERT.DISMISSED` (`EVENT_REGISTRY.ADMIN.GYMS_HEALTH_ALERT_DISMISSED`).

## 11. Caching & Invalidation (Rule 106)
Tenant-versioned Redis cache keys (`admin_health_alerts:{gymId}:{ver}:list|summary:...`, 45s TTL). Version bumped strictly `onAfterCommit` after dismiss.

## 12. Timestamp Semantics (Rule 118)
`detected_at` and `resolved_at` stored as UTC `timestamptz` and serialized as ISO-8601 strings.

## 13. Security & PII Rules (Rule 35)
Parameterized SQL, escaped `ILIKE` wildcards (`ESCAPE '\'`), logical `dismissed_by_user_id` UUID (no cross-DB FK), sanitized 500 error mapping, zero raw SQL leaks.

## 14. Validation
`class-validator` + `class-transformer` validate `severity`, `search`, `branchId`, `page`, `limit (1..100)`, and `format (json|rag)`. Path `:id` validated as RFC UUID (`400`).

## 15. Error Handling & Envelope
Standard `ApiResponse<T>` / `ApiError` with stable `HEALTH_ALERTS.*` codes (`400`/`401`/`404`/`409`/`500`) plus `?format=rag` Markdown projections.

## 16. Localization (EN / HI)
`health-alerts-monitoring-locales/{en,hi}/admin-gyms-health-alerts-monitoring-{messages,errors}.json` — 1:1 parity verified by contract spec and `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_gyms/gyms_health_alerts_monitoring`).
2. Entity/lifecycle: 1 owned table (`gym_health_alerts`).
3. Prod `.ts` source files: `17` (within `5–20` target; Rule 7 split into `read` & `write` repos).
4. Standalone tests: 2 Jest specs, 8-state catalog, 5-slot DI harness, repeat-safe seed helper.
5. DI/sibling isolation: zero sibling imports; `5/7` core slots.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Mounted in `AdminGymsModule` -> `BackendAdminModule`; migration `1766482080000` (#65) in `tenant-runtime-migrations.registry.ts`; 3 SLA entries in `endpoint-sla.registry.ts`; `GYMS.HEALTH_ALERT.DISMISSED` in `event-registry.constants.ts`.

## 19. Frontend Contract Parity & FCRs
Logged `FCR-089..FCR-092` (P0 FE `alerts` route literal pointing to FE page path + `/api/v1` prefix, canonical `CRITICAL|WARNING|INFO` severity, RFC UUID mock IDs, additive `meta` / `branchId` / `status` / `resolvedAt`).

## 20. Test Coverage & Verification Evidence
Unit + contract specs (`2/2` suites, `6/6` tests passed), 8-state catalog, 5-slot DI harness, repeat-safe seed, `type-check=0`, scoped `eslint=0`, `build=0`, `test:sql-parity=0` (`102` migrations / `101` entity files / `97` tables), `test:encoding=0` (`2217` UTF-8 files), `locales:merge=0` (`104` EN + `104` HI), and disposable PostgreSQL proof (`TENANT_MIGRATIONS_RUN=65`, `ALERTS_COLS=17`, `ALERTS_CHECKS=["CHK_health_alerts_resolved","CHK_health_alerts_title","CHK_health_alerts_type"]`, `ALERTS_IDXS=["IDX_health_alerts_br_status","IDX_health_alerts_gym_br_dt","IDX_health_alerts_gym_status_sev","PK_gym_health_alerts"]`, `BAD_TITLE_23514=true`, `BAD_TYPE_23514=true`, `BAD_RESOLVED_23514=true`, `LIST_ALL=2`, `LIST_ESC=1`, `SUM_BEFORE={"total_alerts":2,"critical_alerts":1,"warning_alerts":0,"info_alerts":1}`, `SUM_AFTER={"total_alerts":1,"critical_alerts":0,"warning_alerts":0,"info_alerts":1}`, `FOREIGN_LOCK=true`, `RESOLVED_ONCE=true`, `RESOLVED_TWICE=false`, `OUTBOX=1`, `AUDIT=1`, `PG_VERIFY_HEALTH_ALERTS_OK=true`, `CLEANED_DISPOSABLE_DBS=true`). Zero Selenium / backend E2E / HTTP API testing per user rule.

## 21. Known Environment Caveats
Local Redis (`6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip host-deferred.

## 22. Version History
- `2026-12-24` — Unit 23 implemented and verified against disposable PostgreSQL (`65` tenant migrations). All admin-owned schema migrations are now complete (`23/45`).
