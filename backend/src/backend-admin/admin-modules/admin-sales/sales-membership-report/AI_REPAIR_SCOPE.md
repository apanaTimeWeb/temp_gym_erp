# AI_REPAIR_SCOPE — `admin-sales/sales-membership-report`

- **Unit:** 41 / 45 (`admin-sales` 3 / 6)
- **Role / Domain / Submodule:** `admin` / `admin-sales` / `sales-membership-report`
- **Backend Path:** `backend/src/backend-admin/admin-modules/admin-sales/sales-membership-report`
- **Frontend Read-Only Path:** `frontend/src/app/frontend_admin/admin_sales/sales_membership_report`
- **Status:** IMPLEMENTED & VERIFIED (pending final check run)
- **Owned Route (1 read-only):**
  - `GET /api/v1/admin/sales/membership-report` (`TIER_3_COMPLEX_SYNC`, `500ms`, `idempotencyRequired: false`, supports `?format=rag`)
- **Core Infra Slots:** `3 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`).
- **Cross-Module Writes / Coupling:** ZERO.
- **Database Schema / Migrations:** ZERO new tables or migrations (reads `tenant_settings`, `branches`, `membership_plans`, `member_subscriptions`, `members`, `coupons`, `payment_refunds` in `TENANT_DB`).
- **Honest Schema Note:** `payments` has no `subscription_id`/`plan_id` FK, so per-plan `refund` is honestly `0` with `refundAttributed: false`, while `totals.refunds` reflects real finalized `payment_refunds` (`PROCESSED`/`DISBURSED`, `FCR-157`).
- **Exclusions:** Zero frontend edits/tests, zero Selenium/E2E/API testing, zero unauthorized packages.
