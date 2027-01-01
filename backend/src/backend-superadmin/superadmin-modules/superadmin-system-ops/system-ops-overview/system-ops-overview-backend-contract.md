# `system-ops-overview` — Backend API Contract

Base prefix: `/api/v1/superadmin/system-ops` (requires `SUPERADMIN` JWT).

| Method | Path | Idempotent | Status | Response `data` | Errors |
|---|---|---|---|---|---|
| `GET` | `/summary` (`?format=rag`) | No | `200` | `{ infrastructureStatus, pendingJobs, lastBackupAt, backupStatus, migrationStatus }` | `400`, `401`, `403` |

## Error Codes
- `SYSTEM_OPS_OVERVIEW.AUTH.REQUIRED` (`401`) — `errors.system_ops_overview.unauthenticated`
