# `system-ops-backups` — Backend API Contract

Prefix: `/api/v1/superadmin/system-ops/backups` | Guard: `Roles(UserRole.SUPERADMIN)` + `@ApiBearerAuth('jwt')`

| Method | Path | Idempotent | RAG | Status | Response `data` |
|---|---|---|---|---|---|
| `GET` | `/` | No | Yes | `200` | `BackupRecordWire[]` + `meta` (`total`, `page`, `limit`, `totalPages >= 1`, `hasNextPage`, `hasPrevPage`) |
| `GET` | `/health` | No | Yes | `200` | `{ summary, tenants, restoreHistory }` |
| `GET` | `/schedule` | No | Yes | `200` | `{ cronExpression, retentionDays, updatedAt }` |
| `GET` | `/:id/download` | No | Yes (redacted) | `200` / `404` | `{ downloadUrl }` |
| `PATCH` | `/schedule` | Yes (UUIDv4) | No | `200` / `400` / `409` | `{ cronExpression, retentionDays, updatedAt }` |
| `POST` | `/trigger` | Yes (UUIDv4) | No | `202` / `409` | `null` |
| `POST` | `/:id/restore` | Yes (UUIDv4) | No | `202` / `404` / `409` | `null` |
