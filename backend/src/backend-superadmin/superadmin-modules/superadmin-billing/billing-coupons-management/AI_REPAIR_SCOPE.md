# AI_REPAIR_SCOPE — billing-coupons-management

- **Submodule Path:** `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/`
- **Role / Domain:** `superadmin` / `superadmin-billing`
- **Owned Endpoints (`7`):** `GET/POST /api/v1/superadmin/saas-billing/coupons`, `PATCH/DELETE /:id`, `POST /:id/restore`, `PATCH /:id/status`, `GET /:id/redemptions`
- **Owned Tables (`MASTER_DB`):** `platform_saas_coupons` (existing), `platform_saas_coupon_redemptions` (new immutable forward migration `1766478460000`)
- **Core Dependency Slots:** `7 / 7` (`ApiResponse`, `TenantContext`, `RolesGuard`, `RateLimitGuard`, `IdempotencyService`, `UnitOfWorkService`, `EventsOutbox`)
- **Cross-Sibling Imports:** `0` (strict Rule 0A.2 isolation; `exports:` empty)
