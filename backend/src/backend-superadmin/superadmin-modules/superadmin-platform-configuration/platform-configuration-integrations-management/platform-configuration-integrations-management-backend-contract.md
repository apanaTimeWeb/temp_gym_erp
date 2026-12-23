# platform-configuration-integrations-management — API & Event Contract

- `GET /api/v1/superadmin/integrations` -> `{ tenants, integrations, webhooks, keys }` (`?format=rag` secret-free).
- `POST /api/v1/superadmin/integrations/keys` (`@Idempotent()`, `201`) -> `{ key, secretKey }` (`secretKey` returned once; `[REDACTED_ONE_TIME_SECRET]` on replay).
- Role: `SUPERADMIN` (`@ApiBearerAuth('jwt')`, `@CurrentUser()` `401` guard).
- Owned Tables: `platform_integrations`, `platform_integration_api_keys` (additive migration `1766478820000`).
- Same-DB Read-Only Joins: `platform_gyms` (no PII), `events_outbox` (`WEBHOOK.%` / `SUPERADMIN.INTEGRATION%`).
- Emitted Event: `SUPERADMIN.INTEGRATION_KEY.CREATED`.
