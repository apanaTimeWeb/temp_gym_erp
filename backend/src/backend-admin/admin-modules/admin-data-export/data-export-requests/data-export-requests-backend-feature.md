---
feature: "data-export-requests"
owner_role: "admin"
domain: "admin-data-export"
api_version: "v1"
route_prefix: "/api/v1/admin/data-export"
db_target: "TENANT_DB"
owned_tables:
  - "data_export_requests"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 14
external_dependency_slots_used: 4
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-29"
---

# Data Export Requests — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Owns `TENANT_DB.data_export_requests` and strictly 1 async enqueue command endpoint `POST /api/v1/admin/data-export/requests`. File generation runs asynchronously via the `EXPORT.DATA.REQUESTED` outbox event consumer; no synchronous file bytes or fake public URLs are emitted here.

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `POST` | `/api/v1/admin/data-export/requests` | `CommandController.createExportRequest` | Required (`Idempotency-Key`, UUIDv4) | `TIER_4_ASYNC_BACKGROUND` (`500ms`) |

## 3. Permissions and Role Rules
`@Roles(UserRole.ADMIN)` on `CommandController`; missing actor throws `401 DATA_EXPORT.AUTH.UNAUTHENTICATED`.

## 4. Multi-Tenancy & Database Isolation
`gymId` comes strictly from verified `TenantContextService.getGymId()` (client `targetGym` never overrides tenant authority). Optional `branchId` validates RFC UUID (`400`) and active branch ownership (`404 DATA_EXPORT.BRANCH.NOT_FOUND` on foreign branch).

## 5. Owned Schema & Migrations
- Base migration (unchanged): `1766479560000-AdminDataExport-CreateExportRequestsTable.ts`.
- Forward additive migration: `1766482020000-AdminDataExport-AddRequestMetadataAndConstraints.ts` (`export_format`, `from_date`, `to_date`, `preset_id`, `failure_code`, `completed_at`, 3 CHECK constraints `CHK_data_export_fmt`/`CHK_data_export_type`/`CHK_data_export_dates`, 2 indexes `IDX_data_export_gym_user_dt`/`IDX_data_export_expires`).
- Registered at `backend/src/database/tenant-entities.registry.ts:96`.

## 6. Same-DB Read-Only Joins
Read-only branch existence check against `branches` strictly scoped by `gym_id` and `deleted_at IS NULL`. Zero sibling writes.

## 7. Monetary Scope (Rule 109)
Non-monetary module (zero currency/payment/ledger columns owned).

## 8. Concurrency & Atomicity
`UnitOfWorkService.execute` atomically inserts `data_export_requests` (`status = 'PENDING'`, `object_key = null`), `events_outbox` (`EXPORT.DATA.REQUESTED`), and `audit_logs` (`DATA_EXPORT_REQUEST`). Zero file generation or external I/O inside DB tx.

## 9. Idempotency Contract (Rule 103)
`@Idempotent()` + `IdempotencyService.executeOnce` bound to `(actorId, tenantScope, endpoint, idempotencyKey, payload)`. Replays return cached `202 Accepted` with `X-Cache: IDEMPOTENCY_HIT`.

## 10. Events & Transactional Outbox (Rule 50)
- Emitted: `EXPORT.DATA.REQUESTED` (`EVENT_REGISTRY.ADMIN.EXPORT_DATA_REQUESTED`).
- Existing worker event untouched: `EXPORT.DATA.COMPLETED`.

## 11. Caching & Invalidation (Rule 106)
POST-only command submodule; zero GET routes to cache. Duplicate requests protected by Rule 103 idempotency.

## 12. Async Lifecycle & Expiry Semantics (Rule 110 & 118)
- DB persists canonical `status = 'PENDING'`, `object_key = null`, `expires_at = UTC now + 48 hours`.
- Date-only `fromDate`/`toDate` verified as real ISO calendar dates, `toDate >= fromDate`, and span `<= 366` days.
- HTTP response returns `202 Accepted` with `data: { requestId, status: 'QUEUED', dataType, format, fromDate, toDate, branchId, expiresAt }`.

## 13. Security & Private Storage (Rule 32 & 35)
Stores private `object_key` only (null on enqueue; never public URL or raw file bytes). Logical `requested_by_user_id` UUID (no cross-DB FK). `presetId` sanitized via `sanitizePlainText`. Parameterized SQL, `statement_timeout` enforced & reset, zero raw SQL leaks.

## 14. Validation
`class-validator` + `class-transformer` on `CreateDataExportRequestDto` (whitelist/forbidNonWhitelisted/transform). Domain layer accepts canonical `SCREAMING_SNAKE_CASE` enums and FE display aliases (`'Full Report'`, `'Excel (.xlsx)'`).

## 15. Error Handling & Envelope
Standard `ApiResponse<T>` / `ApiError` with stable `DATA_EXPORT.*` codes (`400`/`401`/`404`/`500`).

## 16. Localization (EN / HI)
`requests-locales/{en,hi}/admin-data-export-requests-{messages,errors}.json` — 1:1 parity verified by contract spec and `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_data_export/data_export_requests`).
2. Entity/lifecycle: 1 owned table (`data_export_requests`).
3. Prod `.ts` source files: `14` (within `5–20` target; Rule 7 split into `read` & `write` repos).
4. Standalone tests: 2 Jest specs, 8-state catalog, 4-slot DI harness, repeat-safe seed helper.
5. DI/sibling isolation: zero sibling imports; `4/7` core slots.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Mounted in `AdminDataExportModule` -> `BackendAdminModule`; migration `1766482020000` (#64) in `tenant-runtime-migrations.registry.ts`; 1 SLA entry in `endpoint-sla.registry.ts`; `EXPORT.DATA.REQUESTED` in `event-registry.constants.ts`.

## 19. Frontend Contract Parity & FCRs
Logged `FCR-085..FCR-088` (`/api/v1` prefix, canonical `SCREAMING_SNAKE_CASE` `dataType`/`format`, UUID `branchId` replacing hardcoded `targetGym` names, async `202 QUEUED` + `expiresAt` contract with zero fake `downloadUrl`/`fileContent`).

## 20. Test Coverage & Verification Evidence
Unit + contract specs (`2/2` suites, `6/6` tests passed), 8-state catalog, 4-slot DI harness, repeat-safe seed, `type-check=0`, scoped `eslint=0`, `build=0`, `test:sql-parity=0` (`101` migrations / `101` entity files / `97` tables), `test:encoding=0` (`2187` UTF-8 files), `locales:merge=0` (`102` EN + `102` HI), and disposable PostgreSQL proof (`TENANT_MIGRATIONS_RUN=64`, `EXP_COLS=17`, `EXP_CHECKS=["CHK_data_export_dates","CHK_data_export_fmt","CHK_data_export_type"]`, `EXP_IDXS=["IDX_data_export_expires","IDX_data_export_gym_status","IDX_data_export_gym_user_dt","PK_data_export_requests"]`, `BAD_FMT_23514=true`, `BAD_TYPE_23514=true`, `BAD_DATE_23514=true`, `BR_A=true`, `BR_B_FOR_A=false`, `ROW={"status":"PENDING","object_key":null,"export_type":"FULL_REPORT","export_format":"XLSX"}`, `OUTBOX=1`, `AUDIT=1`, `PG_VERIFY_DATA_EXPORT_OK=true`, `CLEANED_DISPOSABLE_DBS=true`). Zero Selenium / backend E2E / HTTP API testing per user rule.

## 21. Known Environment Caveats
Local Redis (`6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip host-deferred.

## 22. Version History
- `2026-12-24` — Unit 22 implemented, completing `admin-data-export` (`1/1`), and verified against disposable PostgreSQL (`64` tenant migrations).
- `2026-12-29` — Deep FE+BE Unit 14 parity audit: replaced raw HTTP status literals in `mock-scenarios.ts` with `HttpStatus.*`, added `CreateDataExportRequestDto` `class-validator` regression test, synced docs.
