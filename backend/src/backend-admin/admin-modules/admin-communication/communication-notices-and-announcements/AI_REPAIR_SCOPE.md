# AI_REPAIR_SCOPE — `admin-communication/communication-notices-and-announcements`

- **Role:** `admin`
- **Domain:** `admin-communication`
- **Submodule:** `communication-notices-and-announcements`
- **Database Ownership:** `TENANT_DB.announcements` (base migration `1766479380000`, additive forward migration `1766481840000-AdminCommNotices-AddAnnouncementMetadataAndTargeting.ts`)
- **Read-Only Same-DB Lookup:** `branches` (strictly active ownership & name resolution inside caller `gym_id`)
- **External Dependency Budget:** `5 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`)
- **Emitted Outbox Events:** `COMM.ANNOUNCEMENT.{CREATED,UPDATED,DELETED,PIN_TOGGLED}`
- **Excluded Out-of-Scope Folders:** `frontend/` (read-only), remaining 2 `admin-communication` submodules (pending)
