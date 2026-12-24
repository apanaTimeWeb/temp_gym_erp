# AI Repair Scope — `admin-dashboard/dashboard-overview`

- **Role:** `admin`
- **Domain:** `admin-dashboard` (Submodule `1 / 1` — domain COMPLETE)
- **Backend Path:** `backend/src/backend-admin/admin-modules/admin-dashboard/dashboard-overview`
- **Frontend Contract (Read-Only):** `frontend/src/app/frontend_admin/admin_dashboard/dashboard_overview`
- **Mounted Route (1, read-only):** `GET /api/v1/admin/dashboard/fetchDashboardStats` (`?range`, `startDate`, `endDate`, `branchId`, `format=json|rag`).
- **Exclusions Enforced:** Zero frontend edits, zero Selenium/backend E2E/HTTP API tests, zero duplicate DDL (reads authoritative `TENANT_DB` tables only), zero sibling module imports.
- **Open Cross-Unit Note:** Unit 3 read-only gap (`TenantStaffPermissionOverrideEntity` missing from `backend/src/database/tenant-entities.registry.ts`) remains untouched pending separate approval.
