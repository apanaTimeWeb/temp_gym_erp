# AI_REPAIR_SCOPE — analytics-reports-health

- **Submodule Path:** `backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/`
- **Role / Domain:** `superadmin` / `superadmin-analytics`
- **Owned Endpoint:** `GET /api/v1/superadmin/reports/health` (`?format=rag` supported)
- **Database Placement:** `MASTER_DB` (read-only across 7 tables using 5 independent `LATERAL` subqueries; zero owned DDL)
- **Core Dependency Slots:** `4 / 7` (`ApiResponse`, `TenantContext`, `RolesGuard`, `RateLimitGuard`)
- **Cross-Sibling Imports:** `0` (strict Rule 0A.2 isolation; `exports:` empty)
