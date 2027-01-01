---
feature: "attendance-reports"
owner_role: "admin"
domain: "admin-attendance"
api_version: "v1"
route_prefix: "/api/v1/admin/reports/attendance"
db_target: "TENANT_DB"
owned_tables: []
read_only_tables:
  - "attendance_records"
  - "branches"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 11
external_dependency_slots_used: 3
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-29"
---

# Attendance Reports — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Read-only analytics submodule aggregating member attendance check-ins into branch summaries and 7-day ISO weekday heatmaps under `/api/v1/admin/reports/attendance`. Binary export (`/export`) is intentionally NOT invented because the FE explicitly marks it `BINARY_EXPORT_CONTRACT_UNVERIFIED`.

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/reports/attendance` | `QueryController.fetchAttendanceReport` | Not required | `TIER_3_COMPLEX_SYNC` |
| `GET` | `/api/v1/admin/reports/attendance/branch-references` | `QueryController.fetchBranchReferences` | Not required | `TIER_2_STANDARD_CRUD` |

## 3. Permissions and Role Rules
`@Roles(UserRole.ADMIN)` on `QueryController`; missing actor throws `401 ATTENDANCE_REPORTS.AUTH.UNAUTHENTICATED`.

## 4. Multi-Tenancy & Database Isolation
`gymId` comes strictly from verified `TenantContextService.getGymId()`. Optional `branchId` validates RFC UUID (`400`) and ownership (`404 ATTENDANCE_REPORTS.BRANCH.NOT_FOUND` on foreign branch).

## 5. Owned Schema & Migrations
Zero owned tables or migrations (read-only consumer of `attendance_records` owned by `attendance-dashboard` and `branches` owned by `gyms-branches-directory`).

## 6. Same-DB Read-Only Queries
Parameterized queries across `branches` and `attendance_records` (`subject_type = 'MEMBER'`, `deleted_at IS NULL`, `gym_id` predicate).

## 7. Monetary Scope (Rule 109)
Non-monetary module (zero currency/payment/ledger columns).

## 8. Concurrency & Atomicity
Strictly read-only GET queries; zero DB mutations or locks.

## 9. Idempotency Contract (Rule 103)
Read-only GET endpoints; Rule 103 excludes GET from `Idempotency-Key`.

## 10. Events & Transactional Outbox (Rule 50)
`emittedEvents: []`, `consumedEvents: []`.

## 11. Caching & Invalidation (Rule 106)
Tenant-scoped Redis cache keys (`admin_attendance_reports:{gymId}:report|branch_refs:...`, 45s TTL).

## 12. Date Boundaries & Formulas (Rule 118)
- Inclusive real calendar range `[from, to]` with span `<= 366` days.
- `totalCheckIns`: member rows with `status IN ('PRESENT', 'LATE')`.
- `attendanceRate`: `totalRecords > 0 ? round(totalCheckIns * 1000 / totalRecords) / 10 : 0` (clamped `[0, 100]`).
- `avgDailyAttendance`: `round(totalCheckIns * 10 / inclusiveDays) / 10`.
- `peakDay`: weekday name (`Monday..Sunday`) with highest check-in count, or `'N/A'` when zero check-ins exist.
- `attendanceHeatmap`: 7 weekday cells (`Mon..Sun`, ISO `ISODOW 1..7`) per branch in scope.

## 13. Security & PII Rules (Rule 35)
Aggregated counts and branch names only (zero member PII returned). Parameterized SQL, `statement_timeout` enforced & reset, sanitized 500 error mapping.

## 14. Validation
`class-validator` + `class-transformer` validate `from`, `to` (`YYYY-MM-DD`), optional `branchId` (UUID or `all`), and `format (json|rag)`.

## 15. Error Handling & Envelope
Standard `ApiResponse<T>` / `ApiError` with stable `ATTENDANCE_REPORTS.*` codes (`400`/`401`/`404`/`500`) plus `?format=rag` Markdown projections.

## 16. Localization (EN / HI)
`reports-locales/{en,hi}/admin-attendance-reports-{messages,errors}.json` — 1:1 parity verified by contract spec and `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_attendance/attendance_reports`).
2. Entity/lifecycle: read-only reporting view (`0` owned tables).
3. Prod `.ts` source files: `11` (within `5–20` target).
4. Standalone tests: 2 Jest specs, 8-state catalog, 3-slot DI harness, repeat-safe seed helper.
5. DI/sibling isolation: zero sibling imports; `3/7` core slots.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Mounted in `AdminAttendanceModule` -> `BackendAdminModule`; 2 SLA entries in `endpoint-sla.registry.ts`.

## 19. Frontend Contract Parity & FCRs
Logged `FCR-093..FCR-096` (`/api/v1` prefix, RFC UUID mock branch IDs, `'N/A'` empty peakDay / `branchId` semantics, and blocked `/export` routed to async `admin-data-export/data-export-requests`).

## 20. Test Coverage & Verification Evidence
Unit + contract specs (`2/2` suites, `5/5` tests passed), 8-state catalog, 3-slot DI harness, repeat-safe seed, `type-check=0`, scoped `eslint=0`, `build=0`, `test:sql-parity=0` (`102` migrations / `101` entity files / `97` tables), `test:encoding=0` (`2243` UTF-8 files), `locales:merge=0` (`106` EN + `106` HI), and disposable PostgreSQL proof (`TENANT_MIGRATIONS_RUN=65`, `BR_A=1`, `BR_FOREIGN=0`, `TOTALS=[{"branch_id":"11111111-1111-4111-8111-111111111111","total_check_ins":2,"total_records":3}]`, `WEEKDAYS=[{"branch_id":"11111111-1111-4111-8111-111111111111","iso_dow":1,"check_ins":2,"total_records":2},{"branch_id":"11111111-1111-4111-8111-111111111111","iso_dow":3,"check_ins":0,"total_records":1}]`, `PG_VERIFY_ATTENDANCE_REPORTS_OK=true`, `CLEANED_DISPOSABLE_DBS=true`). Zero Selenium / backend E2E / HTTP API testing per user rule.

## 21. Known Environment Caveats
Local Redis (`6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip host-deferred.

## 22. Version History
- `2026-12-29` — Combined Unit 2 audit & repair: replaced raw HTTP status literals in `admin-attendance-reports-query.controller.ts` & `admin-attendance-reports-mock-scenarios.ts` with `HttpStatus.*` (Rule 9); verified paired FE/BE contract, Jest, ESLint, type-check, build, sql-parity, encoding, and disposable PG 19 queries.
- `2026-12-24` — Unit 24 implemented, completing `admin-attendance` (`2/2`), and verified against disposable PostgreSQL (`65` tenant migrations).
