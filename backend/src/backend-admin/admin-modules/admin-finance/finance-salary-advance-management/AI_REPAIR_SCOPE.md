# AI_REPAIR_SCOPE — `admin-finance/finance-salary-advance-management`

- **Role:** `admin`
- **Domain:** `admin-finance`
- **Submodule:** `finance-salary-advance-management`
- **Database Ownership:** `TENANT_DB.salary_advances` (base migration `1766479200000`, additive forward migration `1766481660000-AdminFinanceAdvances-AddAdvanceMetadataAndConstraints.ts`)
- **Read-Only Same-DB Lookup:** `staff` (active ownership verification strictly inside caller `gym_id`)
- **External Dependency Budget:** `5 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`)
- **Zero Sibling Table Writes:** Downstream ledger entry (`ADVANCE_GIVEN`) is requested via transactional `events_outbox` (`FINANCE.ADVANCE.CREATED`).
- **Zero Route Collision:** `/admin/hr/staff*` stays owned by Unit 4; `/admin/hr/summary` stays owned by Unit 11.
- **Excluded Out-of-Scope Folders:** `frontend/` (read-only), remaining 7 `admin-finance` submodules (pending)
