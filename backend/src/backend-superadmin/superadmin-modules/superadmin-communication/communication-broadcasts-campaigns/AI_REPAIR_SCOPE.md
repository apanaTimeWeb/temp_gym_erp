# AI_REPAIR_SCOPE — `communication-broadcasts-campaigns`

- **Role:** `superadmin`
- **Domain:** `superadmin-communication`
- **Submodule Path:** `backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns`
- **FE Counterpart:** `frontend/src/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns`
- **Owned Tables (`MASTER_DB`):** `platform_broadcasts`, `platform_broadcast_deliveries`
- **Authorized Same-DB Reads:** `platform_gyms` (PII-free tenant picker, active recipient count, target validation)
- **Core Dependency Slots (`6/7`):** `ApiResponse`, `TenantContext`, `RolesGuard`, `RateLimitGuard`, `IdempotencyService`, `UnitOfWorkService`
- **Forbidden Edits:** Sibling submodules (`communication-messaging-center`, `communication-notifications`), applied migration `1766477620000`, `platform_gyms` DDL, `exports:` arrays, fake SMS/WhatsApp/email delivery claims.
