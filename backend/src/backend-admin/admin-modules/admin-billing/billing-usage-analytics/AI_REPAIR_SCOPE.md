# AI Repair Scope — `admin-billing/billing-usage-analytics`

- **Role:** `admin`
- **Domain:** `admin-billing` (Submodule `7 / 7`)
- **Backend Path:** `backend/src/backend-admin/admin-modules/admin-billing/billing-usage-analytics`
- **Frontend Contract (Read-Only):** `frontend/src/app/frontend_admin/admin_billing/billing_usage_analytics`
- **Mounted Routes:**
  1. `GET /api/v1/admin/usage` (`?format=rag`, Redis versioned 45s cache, `MASTER_DB` + `TENANT_DB` read-only counts)
  2. `POST /api/v1/admin/usage/upgrade-request` (`201 Created`, Rule 103 `Idempotency-Key`, `FOR UPDATE`, `PENDING` upgrade request, `BILLING.USAGE.UPGRADE_REQUESTED`)
- **Exclusions Enforced:** Zero frontend edits, zero Selenium/backend E2E/HTTP API tests, zero duplicate DDL (reuses authoritative `MASTER_DB` and `TENANT_DB` tables), zero sibling module imports.
- **Open Cross-Unit Note:** Unit 3 read-only gap (`TenantStaffPermissionOverrideEntity` missing from `backend/src/database/tenant-entities.registry.ts`) remains untouched pending separate approval.
