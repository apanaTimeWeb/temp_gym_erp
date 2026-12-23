# `system-ops-migrations` — Backend API Contract

Base prefix: `/api/v1/superadmin/system-ops/migrations` (all routes require `SUPERADMIN` JWT).

| Method | Path | Idempotent | Status | Response `data` | Errors |
|---|---|---|---|---|---|
| `GET` | `/` (`?page=&limit=&status=&format=rag`) | No | `200` | `MigrationLog[]` + top-level `meta` (`totalPages >= 1`) | `400`, `401`, `403` |
| `POST` | `/trigger` (`{ targetVersion }`) | Yes (`Idempotency-Key`) | `202` | `{ id, version, status: 'PENDING' }` | `400`, `401`, `403`, `409` |

## Error Codes
- `MIGRATIONS.AUTH.REQUIRED` (`401`) — `errors.system_ops_migrations.unauthenticated`
- `MIGRATIONS.ROLLOUT.NO_ACTIVE_TENANTS` (`409`) — `errors.system_ops_migrations.noActiveTenants`
- `MIGRATIONS.ROLLOUT.ALREADY_QUEUED` (`409`) — `errors.system_ops_migrations.alreadyQueued`

## Registered Domain Event
- `SUPERADMIN.MIGRATION.TRIGGERED`
