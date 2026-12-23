# auth-logout — Cross-Domain & Event Dependencies Map (Rule 49)

## Consumed Host Infrastructure
- `CoreModule` (`AppConfigService`, `JwtModule`, `RATE_LIMIT_TIERS`)
- `InfrastructureModule` (`MasterDataSourceProvider`, `UnitOfWorkService`, `IdempotencyService`, `TenantContextService`)

## Same-DB Table Integration (Zero Code Coupling — Rule 39A)
- Updates `auth_device_sessions`, `auth_refresh_tokens`, and `auth_push_devices` via local parameterized SQL inside `AuthLogoutWriteRepository`.

## Durable Events Emitted (via `events_outbox`)
- `AUTH.SESSION.REVOKED`
