# AI Repair Scope — `admin-finance/finance-revenue-report`

- **Role:** `admin`
- **Domain:** `admin-finance` (`12 / 13` submodules completed)
- **Backend Path:** `backend/src/backend-admin/admin-modules/admin-finance/finance-revenue-report`
- **Frontend Contract (Read-Only):** `frontend/src/app/frontend_admin/admin_finance/finance_revenue_report`
- **Mounted Routes (2, read-only):**
  - `GET /api/v1/admin/reports/revenue` (`?from&to&branchId&format=json|rag`)
  - `GET /api/v1/admin/reports/revenue/branch-references`
- **Exclusions Enforced:** Zero frontend edits, zero Selenium/backend E2E/HTTP API tests, zero duplicate DDL, zero sibling imports, zero duplicate mount on `/admin/branches/fetchBranches`.
- **Open Cross-Unit Note:** Unit 3 read-only gap (`TenantStaffPermissionOverrideEntity` missing from `backend/src/database/tenant-entities.registry.ts`) remains untouched pending separate approval.
