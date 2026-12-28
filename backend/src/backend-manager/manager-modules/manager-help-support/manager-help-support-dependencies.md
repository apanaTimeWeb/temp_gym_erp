# Domain Dependencies — `manager-help-support`

## Consumed Host Infrastructure (`5/7` budget)
- `TenantContextService` (`@/infrastructure/context/tenant-context.service`)
- `TenantDataSourceManagerService` (`@/infrastructure/database/tenant-datasource-manager.service`)
- `UnitOfWorkService` (`@/infrastructure/database/unit-of-work.service`)
- `IdempotencyService` (`@/infrastructure/redis/idempotency.service`)
- `RedisCacheService` (`@/infrastructure/redis/redis-cache.service`)

## Emitted Outbox Events
- `SUPPORT.TICKET.CREATED`
- `SUPPORT.TICKET.REPLIED`
- `SUPPORT.TICKET.UPDATED`
- `SUPPORT.TICKET.DELETED`

## Sibling Module Imports
- None (`0`).
