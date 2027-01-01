# auth-login — Cross-Domain & Event Dependencies Map (Rule 49)

## Consumed Host Infrastructure
- `CoreModule` (`AppConfigService`, `JwtModule`, `RATE_LIMIT_TIERS`)
- `InfrastructureModule` (`MasterDataSourceProvider`, `UnitOfWorkService`, `RedisClientService`, `IdempotencyService`, `TenantContextService`)

## Same-DB Table Integration (Zero Code Coupling — Rule 39A)
- Writes rows to `auth_device_sessions` and `auth_refresh_tokens` (DDL owned by `auth-session/session-status-refresh-and-restore`) using local parameterized SQL inside the shared `MASTER_DB` transaction.
- Wave 2 deferred FK: `auth_user_tenant_memberships.gym_id -> platform_gyms.id`.

## Durable Events Emitted (via `events_outbox`)
- `AUTH.SESSION.CREATED`
- `AUTH.ACCOUNT.LOCKED` (emitted on exact lockout threshold crossing, UUID-safe `aggregateId`)
