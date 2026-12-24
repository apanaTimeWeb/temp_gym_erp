# AI_REPAIR_SCOPE — `admin-sales/sales-membership-growth-report`

- **Unit:** 40 / 45 (`admin-sales` 2 / 6)
- **Role / Domain / Submodule:** `admin` / `admin-sales` / `sales-membership-growth-report`
- **Backend Path:** `backend/src/backend-admin/admin-modules/admin-sales/sales-membership-growth-report`
- **Frontend Read-Only Path:** `frontend/src/app/frontend_admin/admin_sales/sales_membership_growth_report`
- **Status:** IMPLEMENTED & VERIFIED (pending final check run)
- **Owned Routes (2 read-only):**
  1. `GET /api/v1/admin/reports/members` (`TIER_3_COMPLEX_SYNC`, `500ms`, `idempotencyRequired: false`)
  2. `GET /api/v1/admin/reports/members/branch-references` (`TIER_2_STANDARD_CRUD`, `200ms`, `idempotencyRequired: false`)
- **Intentionally Withheld:** `/admin/reports/export` binary export (logged as `FCR-153` -> async `POST /api/v1/admin/data-export/requests`).
- **Core Infra Slots:** `3 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`).
- **Cross-Module Writes / Coupling:** ZERO.
- **Database Schema / Migrations:** ZERO new tables or migrations (reads `tenant_settings`, `branches`, `members`, `member_subscriptions` inside `TENANT_DB`).
- **Exclusions:** Zero frontend edits/tests, zero Selenium/E2E/API testing, zero unauthorized packages.
