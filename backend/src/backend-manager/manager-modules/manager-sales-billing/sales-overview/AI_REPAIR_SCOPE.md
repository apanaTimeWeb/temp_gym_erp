# AI Repair Scope — `sales-overview`

- **Unit:** `src/backend-manager/manager-modules/manager-sales-billing/sales-overview`
- **Role / Domain:** `manager` / `manager-sales-billing`
- **Mode:** Strictly read-only autonomous reporting submodule (zero own DDL, zero mutations, zero sibling imports)
- **Endpoints Owned (1:1):**
  - `GET /api/v1/manager/sales/overview`
  - `GET /api/v1/manager/sales/membership-report`
  - `GET /api/v1/manager/sales/pending-payments`
  - `GET /api/v1/manager/sales/all-memberships`
- **Core Slots Consumed:** `2/7` (`TenantContextService`, `TenantDataSourceManagerService`)
- **Read-Only Same-DB Tables:** `tenant_settings`, `payments`, `payment_refunds`, `store_orders`, `members`, `member_subscriptions`, `membership_plans`
- **Frontend Scope:** Read-only contract source (`frontend/src/app/frontend_manager/manager_sales_billing/sales_overview`)
- **Excluded Scope:** Python API E2E, Selenium, frontend edits, production DB operations
