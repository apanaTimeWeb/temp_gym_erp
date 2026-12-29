---
feature: "hr-performance-analytics"
owner_role: "admin"
owner_domain: "admin-hr"
module_version: 1
api_version: "v1"
route_count: 1
read_only: true
core_infra_slots: "3/7"
emitted_events: []
consumed_events: []
owned_tables: []
last_verified_date: "2026-12-29"
documentation_status: "current"
---

# Admin HR Performance Analytics — Backend Feature Specification

## 1. Scope and Non-Scope
Owns strictly `GET /api/v1/admin/hr/performance` under `AdminHrModule` (`2/2` final domain leaf). Out of scope: staff CRUD/onboarding (`hr-staff-management`), payroll/advances/dues (`admin-finance`).

## 2. Owned Endpoint Inventory
- `GET /api/v1/admin/hr/performance` (`TIER_3_COMPLEX_SYNC`, `500ms`, `idempotencyRequired: false`, `?period&branchId&search&sortKey&sortDir&format=json|rag`).

## 3. Navigation & Ownership Mapping
1:1 autonomous backend counterpart for `frontend/src/app/frontend_admin/admin_hr/hr_performance_analytics`.

## 4. API Request & Response Contract
See `hr-performance-analytics-backend-contract.md`. Returns `ApiSuccess<StaffPerformanceRecordView[]>` matching FE `z.array(staffPerformanceRecordSchema)` plus honest `ptAssignmentsCount`, `attendanceLogsCount`, `ratingAvailable: false`, and `membersAddedAvailable: false`.

## 5. Authentication & Authorization
`@Roles(UserRole.ADMIN)` + explicit actor check throwing `HrPerfUnauthenticatedException` (`401`).

## 6. Multi-Tenancy & Branch Isolation
Reads `TenantContextService.getGymId()` only. `branchId='all'` or omitted covers all gym branches; foreign/missing UUID returns `404 HR_PERF.BRANCH.NOT_FOUND`.

## 7. Database Ownership & Read-Only Tables
Zero owned migrations/entities. Reads `TENANT_DB.{tenant_settings,branches,staff,coaching_sessions,pt_assignments,members,staff_ratings,attendance_records}`.

## 8. Metric Integrity (Rule 03)
- `sessionsTaken`: `coaching_sessions` with `status = 'COMPLETED'`.
- `ptAssignmentsCount`: non-`CANCELLED` `pt_assignments` created in window.
- `membersAdded`: `members` attributed via `members.added_by = staff.id` (`membersAddedAvailable: true`).
- `attendancePct`: `(PRESENT + LATE) / NULLIF(COUNT(*), 0) * 100` from `attendance_records` (`subject_type = 'STAFF'`).
- `rating`: `ROUND(AVG(staff_ratings.rating_score), 1)` (`ratingAvailable: ratingCount > 0`, honest `0` when zero ratings exist).
- `status`: deterministic from real `attendanceLogsCount` / `attendancePct` (`0 logs -> AVERAGE`, `>=85 -> EXCELLENT`, `>=60 -> AVERAGE`, `<60 -> POOR`).

## 9. Timezone & Date Range Boundaries
Reads `tenant_settings.business_timezone` (fallback `Asia/Kolkata`) and resolves `THIS_MONTH`, `LAST_MONTH`, and `THIS_QUARTER`.

## 10. Caching Strategy
Redis versioned cache (`admin_hr_performance`, `TTL=45s`), scoped by `gymId`, `branchId|ALL`, `period`, `startDate`, `endDate`, `search|ALL`, `sortKey`, `sortDir`.

## 11. RAG Projection
Local `performance-analytics-mappers/admin-hr-performance-analytics-rag.mapper.ts` renders token-optimized Markdown (`Content-Type: text/markdown; charset=utf-8`) when `?format=rag`.

## 12. Validation & Error Codes
`HrPerformanceQueryDto` with strict enum allowlists (`period`, `sortKey`, `sortDir`, `format`) and `ValidateIf` UUIDv4 check allowing `'all'`. Stable codes: `HR_PERF.AUTH.UNAUTHENTICATED` (`401`), `HR_PERF.BRANCH.NOT_FOUND` (`404`), `HR_PERF.QUERY.FAILED` (`500`).

## 13. Security & PII Rules
Returns staff display name, role, branch name, and operational metrics only (zero email/phone/PAN/bank fields). Parameterized SQL with allowlisted `ORDER BY`. `SET/RESET statement_timeout` enforced with `finally` QueryRunner release.

## 14. SLA Registry Entry
Registered in `backend/src/core/config/endpoint-sla.registry.ts` as `TIER_3_COMPLEX_SYNC` (`500ms`, `idempotencyRequired: false`).

## 15. Concurrency & Idempotency
Read-only `GET` endpoint; Rule 103 forbids requiring `Idempotency-Key`.

## 16. Events & Outbox
Zero mutations, zero emitted/consumed events (`emittedEvents: []`).

## 17. Internationalization (EN/HI)
1:1 nested EN/HI locale parity in `performance-analytics-locales/{en,hi}/admin-hr-performance-analytics-{messages,errors}.json`.

## 18. Repository Design
Single focused `admin-hr-performance-analytics-read.repository.ts` (3 clean methods: `getTenantTimezone`, `existsBranch`, fan-out-free `LEFT JOIN LATERAL` `fetchStaffPerformance`).

## 19. Core Dependency Budget
Uses `3/7` approved core slots: `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.

## 20. Verification Evidence
- `PROD_TS_COUNT=12`, `HYGIENE_SIBLING=0`, `CONSOLE=0`, `ANY=0`, `RAW_HTTP=0`, `tc=0`, `el=0`, `bd=0`, `jt=0` (`2/2` suites, `9/9` tests), `sp=0` (`102/101/97`), `en=0` (`2611` UTF-8 files), `lm=0` (`132/132` EN/HI locales).
- Disposable PG (`pg=0`): `TENANT_MIGRATIONS_RUN=65`, `TZ=Asia/Kolkata`, `OWN_BR=true`, `FOR_BR=false`, `COUNT=2`, `SEARCH_STAR=1`, `S1=Coach Star:EXCELLENT:SESS=2:PT=1:ATT=100:RAT=0:false:MEM=0:false`, `S2=Coach Junior:POOR:ATT=0`, `PG_VERIFY_HR_PERFORMANCE_OK=true`, `CLEANED_DISPOSABLE_DBS=true`.
- Local Redis `6379` unavailable (`REDIS_ENABLED=false`); live `backend-auth` JWT HTTP roundtrip deferred (zero Selenium/E2E/API testing per user instruction).

## 21. Known Frontend Contract Deltas
Logged as `FCR-143`..`FCR-146` in `backend/FRONTEND_CHANGE_REQUIRED.md`.

## 22. Rollback & Maintenance
Revert `hr-performance-analytics/` folder, `AdminHrModule` mount, and `endpoint-sla.registry.ts` entry; no DB schema rollback required (`0` owned migrations).
