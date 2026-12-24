# AI Repair Scope — `admin-hr/hr-performance-analytics`

- **Unit:** 37 (`2/2` final submodule of `admin-hr`)
- **Role / Domain / Submodule:** `admin` / `admin-hr` / `hr-performance-analytics`
- **Owned Route:** `GET /api/v1/admin/hr/performance` (`?period&branchId&search&sortKey&sortDir&format=json|rag`)
- **Mode:** Strictly read-only analytics leaf (`0` mutations, `0` owned tables, `0` migrations, `0` emitted events)
- **Authoritative `TENANT_DB` Tables (read-only):** `tenant_settings`, `branches`, `staff`, `coaching_sessions`, `pt_assignments`, `attendance_records`
- **Core Infra Slots (`3/7`):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`
- **Sibling Imports:** NONE
- **Honest Schema Notes:** No staff rating/review table or `members.added_by` attribution column exists in `TENANT_DB`; returns `rating: 0` (`ratingAvailable: false`) and `membersAdded: 0` (`membersAddedAvailable: false`) alongside real `sessionsTaken`, `ptAssignmentsCount`, `attendanceLogsCount`, and `attendancePct` (`FCR-144`, `FCR-145`).
- **Exclusions:** Zero frontend edits/testing, zero Selenium, zero backend E2E or HTTP API testing, zero production DB ops.
