# public-landing — Cross-Domain & Event Dependencies Map (Rule 49)

## Consumed Host Infrastructure
- `CoreModule` (`AppConfigService`, `ValidationExceptionFilter`, `ResponseInterceptor`, `GlobalValidationPipe`, `RATE_LIMIT_TIERS`)
- `InfrastructureModule` (`MasterDataSourceProvider`, `UnitOfWorkService`, `IdempotencyService`, `TenantContextService`, `RedisRateLimitGuard`)

## Cross-Domain Calls
- **None (0)** — completely self-contained `MASTER_DB` lead-intake domain.

## Durable Events Emitted (via `events_outbox`)
- `PUBLIC.BOOKING.SUBMITTED` (`landing-booking` -> future CRM / notification consumers)
- `PUBLIC.CONTACT.SUBMITTED` (`landing-contact` -> future CRM / notification consumers)

## Events Consumed
- None.
