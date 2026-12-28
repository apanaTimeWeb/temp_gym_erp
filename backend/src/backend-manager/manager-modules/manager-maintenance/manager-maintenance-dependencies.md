# Domain Dependencies — `manager-maintenance`

## Consumed Host Infrastructure (`5/7` budget)
- `TenantContextService` (`@/infrastructure/context/tenant-context.service`)
- `TenantDataSourceManagerService` (`@/infrastructure/database/tenant-datasource-manager.service`)
- `UnitOfWorkService` (`@/infrastructure/database/unit-of-work.service`)
- `IdempotencyService` (`@/infrastructure/redis/idempotency.service`)
- `RedisCacheService` (`@/infrastructure/redis/redis-cache.service`)

## Same-DB Read-Only References (`TENANT_DB`)
- `tenant_settings` (`business_timezone` lookup)

## Emitted Outbox Events
- `MAINTENANCE.TICKET.CREATED`
- `MAINTENANCE.TICKET.UPDATED`
- `MAINTENANCE.TICKET.RESOLVED`
- `MAINTENANCE.TICKET.DELETED`

## Sibling Module Imports
- None (`0`).
