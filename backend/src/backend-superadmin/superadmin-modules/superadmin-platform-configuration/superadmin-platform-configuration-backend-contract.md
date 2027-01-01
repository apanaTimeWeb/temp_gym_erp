# superadmin-platform-configuration — Master Domain Contract

| Method | Path | Owner | Role | Notes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/superadmin/features` | `platform-configuration-features-management` | `SUPERADMIN` | `{ flags, notes }` + `?format=rag` |
| `GET` | `/api/v1/superadmin/features/tenants` | `platform-configuration-features-management` | `SUPERADMIN` | Active gyms (no PII) |
| `GET` | `/api/v1/superadmin/features/flags/:id/history` | `platform-configuration-features-management` | `SUPERADMIN` | Audit timeline (no email) |
| `POST` | `/api/v1/superadmin/features/flags` | `platform-configuration-features-management` | `SUPERADMIN` | `@Idempotent()`, `201` |
| `PATCH` | `/api/v1/superadmin/features/flags/:id` | `platform-configuration-features-management` | `SUPERADMIN` | `@Idempotent()`, metadata & canary overrides |
| `POST` | `/api/v1/superadmin/features/flags/:id/toggle` | `platform-configuration-features-management` | `SUPERADMIN` | `@Idempotent()`, `FOR UPDATE` |
| `DELETE` | `/api/v1/superadmin/features/flags/:id` | `platform-configuration-features-management` | `SUPERADMIN` | `@Idempotent()`, returns `data: null` |
| `GET` | `/api/v1/superadmin/integrations` | `platform-configuration-integrations-management` | `SUPERADMIN` | `{ tenants, integrations, webhooks, keys }` + `?format=rag` |
| `POST` | `/api/v1/superadmin/integrations/keys` | `platform-configuration-integrations-management` | `SUPERADMIN` | `@Idempotent()`, SHA-256 hash only, one-time `secretKey` |
| `GET` | `/api/v1/superadmin/release-notes` | `platform-configuration-release-notes` | `SUPERADMIN` | `{ flags, notes }` + `?format=rag` |
| `POST` | `/api/v1/superadmin/release-notes` | `platform-configuration-release-notes` | `SUPERADMIN` | `@Idempotent()`, `201`, `23505 -> 409` |
| `PATCH` | `/api/v1/superadmin/release-notes/:id` | `platform-configuration-release-notes` | `SUPERADMIN` | `@Idempotent()`, `FOR UPDATE` |
| `DELETE` | `/api/v1/superadmin/release-notes/:id` | `platform-configuration-release-notes` | `SUPERADMIN` | `@Idempotent()`, returns `data: null` |
| `GET` | `/api/v1/superadmin/settings` | `platform-configuration-settings-general` | `SUPERADMIN` | `PlatformSettingWire[]` (secrets redacted `""`) + `?format=rag` |
| `GET` | `/api/v1/superadmin/settings/governance` | `platform-configuration-settings-general` | `SUPERADMIN` | Real DB-backed buckets (no secrets) + `?format=rag` |
| `PATCH` | `/api/v1/superadmin/settings/:id` | `platform-configuration-settings-general` | `SUPERADMIN` | `@Idempotent()`, `FOR UPDATE`, AES-256-GCM at rest |
| `GET` | `/api/v1/superadmin/white-labeling/domains` | `platform-configuration-white-labeling-settings` | `SUPERADMIN` | Wildcard-safe search/status filter + `?format=rag` |
| `PATCH` | `/api/v1/superadmin/white-labeling/domains/:id/status` | `platform-configuration-white-labeling-settings` | `SUPERADMIN` | `@Idempotent()`, `FOR UPDATE OF d`, SSL sync |
