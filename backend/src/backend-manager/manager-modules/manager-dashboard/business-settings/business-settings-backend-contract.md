# Business Settings — Frozen Backend Contract

## HTTP Endpoints
- `GET /api/v1/manager/settings` -> `ApiSuccess<ManagerAllSettingsWire>` (`?format=rag`)
- `PATCH /api/v1/manager/settings` -> `200 OK` `ApiSuccess<ManagerAllSettingsWire>` (`Idempotency-Key` UUIDv4 mandatory)

## Error Codes
- `SETTINGS.MANAGER.UNAUTHENTICATED` (`401`)
- `SETTINGS.MANAGER.INVALID_TIMEZONE` (`400`)
- `SETTINGS.MANAGER.INVALID_URL` (`400`)
- `SETTINGS.MANAGER.EMPTY_UPDATE` (`400`)
- `SETTINGS.MANAGER.QUERY_FAILED` (`500`)
- `SETTINGS.MANAGER.MUTATION_FAILED` (`500`)

## Durable Outbox Events
- `SETTINGS.TENANT.UPDATED`
