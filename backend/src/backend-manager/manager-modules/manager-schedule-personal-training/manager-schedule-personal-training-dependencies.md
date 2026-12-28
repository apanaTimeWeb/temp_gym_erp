# Dependencies — `manager-schedule-personal-training`

## Core Host Contracts Consumed
- `pt-assignments` (5/7 slots): `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`.

## Same-DB Read-Only Joins
- `TENANT_DB.members`, `TENANT_DB.staff`, `TENANT_DB.branch_staff`, `TENANT_DB.staff_ratings`, `TENANT_DB.coaching_sessions`.

## Cross-Submodule Events
- Emitted: `PT.ASSIGNMENT.CREATED`, `PT.SESSION.COMPLETED`
- Consumed: None
