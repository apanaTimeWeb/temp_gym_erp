# AI Repair Scope — `admin-reports/reports-cross-domain-overview`

- **Unit:** 39 (`1/1` complete domain `admin-reports`)
- **Role / Domain / Submodule:** `admin` / `admin-reports` / `reports-cross-domain-overview`
- **Owned Route:** `GET /api/v1/admin/reports/cross-domain/overview` (`?months&branchId&format=json|rag`)
- **Mode:** Strictly read-only executive analytics (`0` mutations, `0` owned tables, `0` migrations, `0` emitted events)
- **Authoritative `TENANT_DB` Tables (read-only):** `tenant_settings`, `branches`, `payments`, `payment_refunds`, `expenses`, `payrolls`, `members`, `member_subscriptions`, `attendance_records`
- **Core Infra Slots (`3/7`):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`
- **Sibling Imports:** NONE
- **Exclusions:** Zero frontend edits/testing, zero Selenium, zero backend E2E or HTTP API testing, zero production DB ops.
