# Domain Dependencies — `manager-grievances`

## Consumed Host Infrastructure (`5/7` budget)
- `TenantContextService` (`@/infrastructure/context/tenant-context.service`)
- `TenantDataSourceManagerService` (`@/infrastructure/database/tenant-datasource-manager.service`)
- `UnitOfWorkService` (`@/infrastructure/database/unit-of-work.service`)
- `IdempotencyService` (`@/infrastructure/redis/idempotency.service`)
- `RedisCacheService` (`@/infrastructure/redis/redis-cache.service`)

## Same-DB Read-Only References (`TENANT_DB`)
- `tenant_settings` (`business_timezone` lookup)
- `members` (optional `memberId` branch ownership verification)

## Emitted Outbox Events
- `GRIEVANCES.TICKET.CREATED`
- `GRIEVANCES.TICKET.UPDATED`
- `GRIEVANCES.TICKET.RESOLVED`
- `GRIEVANCES.TICKET.DELETED`

## Sibling Module Imports
- None (`0`).
