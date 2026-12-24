# AI Repair Scope — `admin-gyms/gyms-comparison`

- **Unit:** 36 (`3/3` final submodule of `admin-gyms`)
- **Role / Domain / Submodule:** `admin` / `admin-gyms` / `gyms-comparison`
- **Owned Route:** `GET /api/v1/admin/gyms/comparison` (`?range&startDate&endDate&search&format=json|rag`)
- **Mode:** Strictly read-only analytics leaf (`0` mutations, `0` owned tables, `0` migrations, `0` emitted events)
- **Authoritative `TENANT_DB` Tables (read-only):** `tenant_settings`, `branches`, `payments`, `payment_refunds`, `expenses`, `payrolls`, `members`, `branch_staff`, `staff`, `attendance_records`
- **Core Infra Slots (`3/7`):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`
- **Sibling Imports:** NONE
- **Honest Schema Note:** No equipment inventory table exists in `TENANT_DB` (97 tables checked); returns `equipmentCount: 0` with `equipmentCountAvailable: false` (logged in `FCR-142`).
- **Exclusions:** Zero frontend edits/testing, zero Selenium, zero backend E2E or HTTP API testing, zero production DB ops.
