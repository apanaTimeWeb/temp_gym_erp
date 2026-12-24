# AI_REPAIR_SCOPE — `admin-finance/finance-staff-dues-management`

- **Role:** `admin`
- **Domain:** `admin-finance`
- **Submodule:** `finance-staff-dues-management`
- **Database Ownership:** `TENANT_DB.staff_dues` (base migration `1766479260000`, additive forward migration `1766481720000-AdminFinanceStaffDues-AddDueMetadataAndConstraints.ts`)
- **Read-Only Same-DB Lookup:** `staff` (active ownership verification strictly inside caller `gym_id`)
- **External Dependency Budget:** `5 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`)
- **Zero Sibling Table Writes:** Downstream ledger entry (`DUE_PAID`) is requested via transactional `events_outbox` (`FINANCE.STAFF_DUE.PAID`).
- **Zero Route Collision:** `/admin/hr/staff*` stays owned by Unit 4; `/admin/hr/summary` stays owned by Unit 11.
- **Excluded Out-of-Scope Folders:** `frontend/` (read-only), remaining 6 `admin-finance` submodules (pending)
