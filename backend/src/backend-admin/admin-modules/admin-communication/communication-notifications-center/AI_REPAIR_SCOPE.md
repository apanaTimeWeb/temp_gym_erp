# AI_REPAIR_SCOPE — `admin-communication/communication-notifications-center`

- **Role:** `admin`
- **Domain:** `admin-communication`
- **Submodule:** `communication-notifications-center`
- **Database Ownership:** `TENANT_DB.notifications` (base migration `1766479440000`, additive forward migration `1766481900000-AdminCommNotifs-AddSeverityAndInboxIndexes.ts`)
- **Read-Only Same-DB Join:** `branches` (optional branch name resolution inside caller `gym_id`)
- **External Dependency Budget:** `5 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`)
- **Emitted Outbox Events:** `COMM.NOTIFICATION.READ`, `COMM.NOTIFICATION.READ_ALL`
- **Excluded Out-of-Scope Folders:** `frontend/` (read-only), remaining 1 `admin-communication` submodule (`communication-whatsapp-campaigns`, pending)
