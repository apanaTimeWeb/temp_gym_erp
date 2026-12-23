# AI_REPAIR_SCOPE — analytics-dashboard

- **Role:** `backend-superadmin`
- **Domain:** `superadmin-analytics`
- **Submodule:** `analytics-dashboard`
- **Path:** `backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard`
- **Paired Frontend:** `frontend/src/app/frontend_superadmin/superadmin_analytics/analytics_dashboard`
- **Owned Tables:** None (read-only analytics view over `MASTER_DB.platform_saas_subscriptions` and `MASTER_DB.platform_saas_plans`; zero TS/entity imports)
- **External Core Budget:** `4 / 7` (`ApiResponse`, `TenantContext`, `RolesGuard`, `RateLimitGuard`)
- **Allowed Write Boundary:** Files strictly inside `analytics-dashboard/` plus `superadmin-analytics.module.ts`, parent domain docs, `backend-superadmin.module.ts`, and `endpoint-sla.registry.ts`.
