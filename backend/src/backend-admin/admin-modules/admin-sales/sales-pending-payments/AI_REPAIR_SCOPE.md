# AI_REPAIR_SCOPE — `admin-sales/sales-pending-payments`

- **Unit:** 43 / 45 (`admin-sales` 5 / 6)
- **Role / Domain / Submodule:** `admin` / `admin-sales` / `sales-pending-payments`
- **Backend Path:** `backend/src/backend-admin/admin-modules/admin-sales/sales-pending-payments`
- **Frontend Read-Only Path:** `frontend/src/app/frontend_admin/admin_sales/sales_pending_payments`
- **Status:** IMPLEMENTED & VERIFIED (pending final check run)
- **Owned Route (1 read-only):**
  - `GET /api/v1/admin/sales/pending-payments` (`TIER_2_STANDARD_CRUD`, `200ms`, `idempotencyRequired: false`, supports `?format=rag`)
- **Core Infra Slots:** `3 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`).
- **Cross-Module Writes / Coupling:** ZERO.
- **Database Schema / Migrations:** ZERO new tables or migrations (reads `tenant_settings`, `branches`, `membership_plans`, `members`, `member_subscriptions` in `TENANT_DB`).
- **Exclusions:** Zero frontend edits/tests, zero Selenium/E2E/API testing, zero unauthorized packages.
