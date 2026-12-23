# AI_REPAIR_SCOPE — analytics-reports-center

- **Submodule Path:** `backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/`
- **Role / Domain:** `superadmin` / `superadmin-analytics`
- **Owned Endpoint:** `GET /api/v1/superadmin/reports/revenue` (`?format=rag` supported)
- **Database Placement:** `MASTER_DB` (read-only over `platform_saas_subscriptions`, `platform_saas_plans`; zero owned DDL)
- **Core Dependency Slots:** `4 / 7` (`ApiResponse`, `TenantContext`, `RolesGuard`, `RateLimitGuard`)
- **Cross-Sibling Imports:** `0` (strict Rule 0A.2 isolation; `exports:` empty)
- **Non-Owned HTTP Contracts Consumed by FE Sibling Leaf:**
  - `GET /api/v1/superadmin/reports/cancellations` — owned by `analytics-reports-cancellations` (live Unit 06)
  - `GET /api/v1/superadmin/reports/health` — owned by `analytics-reports-health` (pending Unit 08)
  - `POST /api/v1/superadmin/export-data` — owned by `account-profile-overview` (live Unit 01; FE `url_config.ts` aligned from `/export-data` to `/superadmin/export-data`)
