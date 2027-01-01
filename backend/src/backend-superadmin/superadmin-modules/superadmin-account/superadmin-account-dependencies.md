# superadmin-account — Cross-Domain & Event Dependencies Map (Rule 49)

## Consumed Host Infrastructure
- `CoreModule` (`RolesGuard`, `RATE_LIMIT_TIERS`, `ERROR_CATEGORIES`, sanitization/UUID utils)
- `InfrastructureModule` (`MasterDataSourceProvider`, `UnitOfWorkService`, `IdempotencyService`, `TenantContextService`)

## Same-DB Table Integration (Zero Code Coupling — Rule 39A)
- DDL Owner: `platform_superadmin_profiles`.
- Local parameterized SQL reads/updates `users` (`backend-auth/auth-login` owner), reads/revokes other `auth_device_sessions`, `auth_refresh_tokens`, and `auth_push_devices` (`backend-auth/auth-session` owner), and reads `auth_user_tenant_memberships`.

## Durable Events Emitted (via `events_outbox`)
- `SUPERADMIN.ACCOUNT_PROFILE.UPDATED`
- `SUPERADMIN.ACCOUNT_EXPORT.REQUESTED`
- `SUPERADMIN.ACCOUNT_PASSWORD.UPDATED`
- `SUPERADMIN.ACCOUNT_TWO_FACTOR.UPDATED`
