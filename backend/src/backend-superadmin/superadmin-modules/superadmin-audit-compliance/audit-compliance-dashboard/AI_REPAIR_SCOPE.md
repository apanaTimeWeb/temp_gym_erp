# AI_REPAIR_SCOPE — audit-compliance-dashboard

- **Submodule Path:** `backend/src/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/`
- **Role / Domain:** `superadmin` / `superadmin-audit-compliance`
- **Owned Endpoint:** `GET /api/v1/superadmin/compliance` (`?format=rag` supported)
- **Database Placement:** `MASTER_DB` (read-only across `platform_gyms`, `platform_saas_subscriptions`, `platform_custom_domains`, `platform_settings`; zero owned DDL)
- **Core Dependency Slots:** `4 / 7` (`ApiResponse`, `TenantContext`, `RolesGuard`, `RateLimitGuard`)
- **Cross-Sibling Imports:** `0` (strict Rule 0A.2 isolation; `exports:` empty)
