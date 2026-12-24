# AI Repair Scope — `admin-finance/finance-branch-profit-and-loss`

- **Role:** `admin`
- **Domain:** `admin-finance` (`8 / 13` submodules completed)
- **Backend Path:** `backend/src/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss`
- **Frontend Contract (Read-Only):** `frontend/src/app/frontend_admin/admin_finance/finance_branch_profit_and_loss`
- **Mounted Route (1, read-only):** `GET /api/v1/admin/finance/branch-pnl` (`?period&status&sortKey&sortDir&format=json|rag`).
- **Exclusions Enforced:** Zero frontend edits, zero Selenium/backend E2E/HTTP API tests, zero duplicate DDL, zero sibling module imports.
- **Open Cross-Unit Note:** Unit 3 read-only gap (`TenantStaffPermissionOverrideEntity` missing from `backend/src/database/tenant-entities.registry.ts`) remains untouched pending separate approval.
