# AI Repair Scope — `dashboard-overview`

- **Writable Scope:** `src/backend-manager/manager-modules/manager-dashboard/dashboard-overview/**`
- **Role / Domain:** `manager` / `manager-dashboard`
- **Mode:** Strictly READ-ONLY (zero owned tables, zero DDL, zero migrations, zero mutations)
- **Read-Only Same-DB Tables:** `members`, `member_subscriptions`, `membership_plans`, `payments`, `payment_refunds`, `staff`, `store_products`, `inquiries`, `attendance_records`, `pt_assignments`, `tenant_settings`
- **Sibling Imports:** `0`
- **Core Slot Budget:** `3/7` (`TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`)
- **Frontend Counterpart (Read-Only):** `frontend/src/app/frontend_manager/manager_dashboard/dashboard_overview/`
