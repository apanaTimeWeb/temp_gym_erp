# AI_REPAIR_SCOPE — analytics-reports-cancellations

- **Role:** `backend-superadmin`
- **Domain:** `superadmin-analytics`
- **Submodule:** `analytics-reports-cancellations`
- **Path:** `backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations`
- **Paired Frontend:** `frontend/src/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations`
- **Owned Tables:** None (read-only joins across `MASTER_DB.platform_saas_subscriptions`, `platform_gyms`, `platform_saas_plans`, `platform_gym_lifecycle_events`)
- **External Core Budget:** `4 / 7` (`ApiResponse`, `TenantContext`, `RolesGuard`, `RateLimitGuard`)
- **Allowed Write Boundary:** Files strictly inside `analytics-reports-cancellations/` plus `superadmin-analytics.module.ts`, parent domain docs, and `endpoint-sla.registry.ts`.
