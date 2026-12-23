# platform-configuration-settings-general — API Contract

| Method | Path | Auth | Idempotency | Request | Response (`data`) | Errors |
| --- | --- | --- | --- | --- | --- | --- |
| `GET` | `/api/v1/superadmin/settings` | `SUPERADMIN` | No | `?format=rag` optional | `PlatformSettingWire[]` (sensitive `value: ""`) | `401`, `403` |
| `GET` | `/api/v1/superadmin/settings/governance` | `SUPERADMIN` | No | `?format=rag` optional | `{ billing, security, data, communication }` | `401`, `403` |
| `PATCH` | `/api/v1/superadmin/settings/:id` | `SUPERADMIN` | Required (`UUIDv4`) | `{ value: string }` | `PlatformSettingWire` (sensitive `value: ""`) | `400`, `401`, `403`, `404`, `409` |
