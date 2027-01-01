# `system-ops-jobs` — Backend API Contract

Base prefix: `/api/v1/superadmin/system-ops/jobs` (all routes require `SUPERADMIN` JWT; all writes require `Idempotency-Key` / `X-Idempotency-Key` UUIDv4).

| Method | Path | Idempotent | Response `data` | Errors |
|---|---|---|---|---|
| `GET` | `/` (`?page=&limit=&status=&queue=&format=rag`) | No | `BackgroundJob[]` + top-level `meta` (`totalPages >= 1`) | `400`, `401`, `403` |
| `GET` | `/queue-health` (`?format=rag`) | No | `{ summary, queues, recentFailures }` | `401`, `403` |
| `POST` | `/retry-all` | Yes | `{ queuedCount }` | `400`, `401`, `403`, `409` |
| `POST` | `/clear-completed` | Yes | `{ affectedCount }` | `400`, `401`, `403`, `409` |
| `POST` | `/bulk-retry` (`{ ids }`) | Yes | `{ affectedCount }` | `400`, `401`, `403`, `409` |
| `POST` | `/bulk-delete` (`{ ids }`) | Yes | `{ affectedCount }` | `400`, `401`, `403`, `409` |
| `POST` | `/:id/retry` | Yes | `BackgroundJob` | `400`, `401`, `403`, `404`, `409` |
| `POST` | `/:id/cancel` | Yes | `BackgroundJob` | `400`, `401`, `403`, `404`, `409` |
| `DELETE` | `/:id` | Yes | `null` | `400`, `401`, `403`, `404`, `409` |

## Error Codes
- `JOBS.AUTH.REQUIRED` (`401`) — `errors.system_ops_jobs.unauthenticated`
- `JOBS.JOB.NOT_FOUND` (`404`) — `errors.system_ops_jobs.notFound`
- `JOBS.JOB.INVALID_STATE` (`409`) — `errors.system_ops_jobs.invalidState`
