# API & Event Contract: `admin-settings/settings-management`

## Endpoints
1. `GET /api/v1/admin/settings/fetchSettings` (`?format=json|rag`)
   - Roles: `UserRole.ADMIN`
   - Returns: `ApiSuccess<AdminSettingsPayload>` (masked `apiKey` and `razorpayWebhookSecret`).
2. `POST /api/v1/admin/settings/updateSettings`
   - Roles: `UserRole.ADMIN`
   - Headers: `Idempotency-Key` (RFC-4122 UUIDv4, or `X-Idempotency-Key`)
   - Body: Non-empty partial subset of `{ profile, notifications, integration, gst, payment, general }` (`general.twoFactorAuth` forbidden).
   - Returns: `200 OK` `ApiSuccess<AdminSettingsPayload>` (`X-Cache: IDEMPOTENCY_HIT` on replay; `409` on payload mismatch).
3. `GET /api/v1/admin/settings/roles-permissions` (`?format=rag`)
   - Roles: `UserRole.ADMIN`
   - Returns: `ApiSuccess<{ roleDefaults, gymOverrides }>` with uppercase Rule 95 roles (`MANAGER | TRAINER | RECEPTIONIST`).

## Events
- `SETTINGS.TENANT.UPDATED` (v1) -> `TENANT_DB.events_outbox` (`payload: { gymId, updatedSections }`, zero secrets).

## Error Codes
- `SETTINGS.AUTH.REQUIRED` (`401`)
- `SETTINGS.PAYLOAD.EMPTY` (`400`)
- `SETTINGS.TWO_FACTOR.READ_ONLY` (`400`)
- `SETTINGS.URL.APP_STORE_INVALID` (`400`)
- `SETTINGS.URL.WEBHOOK_INVALID` (`400`)
- `SETTINGS.QUERY.FAILED` (`500`)
- `SETTINGS.UPDATE.FAILED` (`500`)
- Core idempotency/DTO codes: `VALIDATION.DTO.FAILED` (`400`), `IDEMPOTENCY.KEY.*` (`400`/`409`).
