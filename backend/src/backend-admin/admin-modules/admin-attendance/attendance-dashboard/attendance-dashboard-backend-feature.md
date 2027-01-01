---
feature: "attendance-dashboard"
owner_role: "admin"
domain: "admin-attendance"
api_version: "v1"
route_prefix: "/api/v1/admin/attendance"
db_target: "TENANT_DB"
owned_tables:
  - "attendance_records"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 20
external_dependency_slots_used: 5
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-29"
---

# Attendance Dashboard — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Provides gym admins with real-time member attendance monitoring (paginated list, KPI summary, daily trend, branch references) and daily staff/manager attendance management (paginated logs with counts, roster options, manual punch creation, and audited adjustment). `attendance-reports` remains a separate sibling submodule.

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/attendance/records` | `QueryController.fetchRecords` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |
| `GET` | `/api/v1/admin/attendance/summary` | `QueryController.fetchSummary` | N/A (GET) | `TIER_3_COMPLEX_SYNC` (500ms) |
| `GET` | `/api/v1/admin/attendance/trend` | `QueryController.fetchTrend` | N/A (GET) | `TIER_3_COMPLEX_SYNC` (500ms) |
| `GET` | `/api/v1/admin/attendance/branch-references` | `QueryController.fetchBranchReferences` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |
| `GET` | `/api/v1/admin/attendance/staff-records` | `QueryController.fetchStaffRecords` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |
| `GET` | `/api/v1/admin/attendance/staff-options` | `QueryController.fetchStaffOptions` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |
| `POST` | `/api/v1/admin/attendance/staff-records` | `CommandController.createStaffRecord` | UUIDv4 Key | `TIER_2_STANDARD_CRUD` (200ms) |
| `PATCH` | `/api/v1/admin/attendance/staff-records/:id` | `CommandController.updateStaffRecord` | UUIDv4 Key | `TIER_2_STANDARD_CRUD` (200ms) |

## 3. Permissions and Role Rules
`@Roles(UserRole.ADMIN)` on both controllers; missing actor context throws `401 ATTENDANCE.AUTH.UNAUTHENTICATED`.

## 4. Multi-Tenancy & Database Isolation
`gymId` comes strictly from verified `TenantContextService.getGymId()`. Client `branchId`, `branchName`, and `staffId` values are verified against `TENANT_DB.branches` and `TENANT_DB.staff` owned by caller `gym_id`.

## 5. Owned Schema & Migrations
- Base migration (unchanged): `1766478840000-AdminAttendance-CreateAttendanceRecordsTable.ts`.
- Forward additive migration: `1766481300000-AdminAttendance-AddDashboardMetadataAndConstraints.ts` (`ON_LEAVE` added to `attend_status_enum`, `attend_session_type_enum`, `attend_checkin_method_enum`, 6 metadata columns, `FK_attend_staff_trainer_id`, `CHK_attend_checkout_ge_in`, `CHK_attend_notes_len`, `UQ_attend_subject_date_active`, `IDX_attend_gym_type_date`).
- Entity `AttendanceRecordEntity` registered in `tenant-entities.registry.ts:70`.

## 6. Same-DB Read-Only Joins
Read-only joins scoped strictly by `gym_id` against `members`, `branches`, `staff`, `member_subscriptions` (`LATERAL` latest/active plan), `membership_plans`, and `tenant_settings`. Zero writes to sibling tables.

## 7. Multi-Currency Monetary Contract (Rule 109)
Not applicable (`—`): attendance records contain zero monetary amount columns.

## 8. Concurrency & Atomicity (UnitOfWork)
`PATCH /staff-records/:id` locks the target row `FOR UPDATE` (`subject_type = 'STAFF'`). Both mutations commit row write + redacted `audit_logs` + `events_outbox` atomically inside `UnitOfWorkService.execute()`. Duplicate `(gym_id, subject_type, subject_id, attendance_date)` returns `409 ATTENDANCE.RECORD.DUPLICATE`.

## 9. Idempotency Contract (Rule 103)
Both mutations enforce UUIDv4 `Idempotency-Key` via `IdempotencyService.executeOnce()` backed by `TENANT_DB.idempotency_keys` (`X-Cache: IDEMPOTENCY_HIT` on replay, `409` on payload mismatch). GET exempt.

## 10. Events & Outbox (Rule 50)
Registered in `EVENT_REGISTRY.ADMIN`: `ATTENDANCE.STAFF_RECORD.CREATED`, `ATTENDANCE.STAFF_RECORD.UPDATED`.

## 11. Caching & Invalidation (Rule 106)
Scoped version-stamp key `cache:admin-attendance-dashboard:{gymId}:ver`, SHA-256 `search`/`branchName` hashes, TTL `45s`, invalidated strictly inside `session.onAfterCommit(...)`.

## 12. Analytics Metric Provenance (Rule 118)
All member KPIs (`todayTotal`, `todayPresent`, `todayLate`, `weeklyAverage`, `peakHour` in tenant `business_timezone`, `trendVsLastWeek`, `uniqueMembersThisMonth`) and daily trend points derive strictly from real `TENANT_DB.attendance_records` operational rows (`deleted_at IS NULL`). `staff_role_label` & `shift_label` snapshot role/shift at punch time.

## 13. Security & PII Masking (Rule 35)
Member phones are masked (`••••••XXXX`) in both JSON and RAG projections. `ILIKE` searches escape `\`, `%`, `_` with `ESCAPE '\'`. Notes/names stripped via `sanitizePlainText`. Zero raw SQL/exception leaks.

## 14. Validation & Sorting
`class-validator` + `class-transformer` validate civil dates (rejecting Feb-30 rollover), clock formats (`HH:mm`, `hh:mm AM/PM`, ISO), `checkOutAt >= checkInAt`, `ON_LEAVE` clearing timestamps, UUIDs, canonical enums, and bounded pagination (`page` `1..10000`, `limit` `1..100`).

## 15. Error Handling & Envelope
Standard `ApiResponse<T>` / `ApiError` with stable `ATTENDANCE.*` codes.

## 16. Localization (EN / HI)
`dashboard-locales/{en,hi}/admin-attendance-dashboard-{messages,errors}.json` — 1:1 parity verified by contract spec & `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_attendance/attendance_dashboard`).
2. Entity/lifecycle: 1 owned table (`TENANT_DB.attendance_records`).
3. Prod `.ts` source files: `20` (within `5–20` target; Rule 7 split into member-read, staff-read, and write repos).
4. Standalone tests: 2 Jest specs, 8-state fixture catalog, DI harness, repeat-safe seed.
5. DI/sibling isolation: zero sibling imports; `5/7` core slots.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Mounted in new `AdminAttendanceModule` inside `BackendAdminModule`; migration `1766481300000` (#52) in `tenant-runtime-migrations.registry.ts`; 8 SLA entries; 2 events in `EVENT_REGISTRY.ADMIN`.

## 19. Frontend Contract Parity & FCRs
`FCR-037..FCR-040` resolved on 2026-12-29 in the paired frontend submodule (`attendance_dashboard`): canonical `/api/v1` prefix, `SCREAMING_SNAKE_CASE` enums across types/constants/schemas/UI/MSW/tests, nullable `checkInTime` + preserved server-masked `memberPhone`, RFC UUID mock IDs, and `CUSTOM` `startDate`/`endDate` UI controls. Remaining schema note: `staff` table has no shift column, so `findStaffOptions` returns default `StaffAttendanceShift.MORNING` (`CONTRACT_MISSING`). `member-read.repository.ts` `LATERAL` join intentionally omits `mp."deleted_at" IS NULL` to preserve historical plan names on past attendance rows.

## 20. Test Coverage & Verification Evidence
Unit + contract specs (2/2 suites, 6/6 tests), `type-check` (0 errors), `test:sql-parity` (125 migrations / 106 entities / 102 tables PASS), `test:encoding` (4471 files clean UTF-8 no-BOM PASS), 8-state catalog, DI harness, repeat-safe seed, and disposable local PG 19 proof (`smart_gym_master_audit_disposable`: 38 migrations, `smart_gym_tenant_audit_disposable`: 88 migrations; all 7 raw SQL queries + cross-tenant isolation `0` + `23505 UQ_attend_subject_date_active` + `23514 CHK_attend_checkout_ge_in` PASS).

## 21. Known Environment Caveats
Local Redis (`6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip & cross-origin local env (`frontend/.env.local` `127.0.0.1:4000` vs `backend/.env` `CORS_ALLOWED_ORIGINS=http://localhost:3000`) remain host-runtime items.

## 22. Version History
- `2026-12-29` — Combined FE+BE Unit 1 audit/fix: included sanitized `adminNotes` in idempotency payload fingerprint (`orchestrator.service.ts`), added explicit `deletedAt: IsNull()` + 0-row `AttendanceNotFoundException` (`write.repository.ts`), replaced raw status integers with `HttpStatus.*` in tests/fixtures, re-verified against live disposable PG 19 + Jest + `tsc` + SQL parity + encoding.
- `2026-12-23` — Unit 10 implemented, wired, and verified against disposable PostgreSQL (`52` tenant migrations).
