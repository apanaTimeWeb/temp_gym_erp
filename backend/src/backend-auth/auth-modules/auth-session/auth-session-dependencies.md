# auth-session — Cross-Domain & Event Dependencies Map (Rule 49)

## Consumed Host Infrastructure
- `CoreModule` (`AppConfigService`, `JwtModule`, `RATE_LIMIT_TIERS`, `JwtAuthGuard`)
- `InfrastructureModule` (`MasterDataSourceProvider`, `UnitOfWorkService`, `IdempotencyService`, `TenantContextService`)

## Same-DB Table Ownership (Rule 39A)
- DDL Owner of `auth_device_sessions`, `auth_refresh_tokens`, `auth_push_devices`.
- Read queries join `users` and `auth_user_tenant_memberships` via parameterized SQL (zero sibling imports).

## Durable Events Emitted (via `events_outbox`)
- `AUTH.REFRESH.REUSE_DETECTED`
- `AUTH.SESSION.REFRESHED` (registered)
- `AUTH.GHOST_SESSION.RESTORED` (reserved for Wave 2)
