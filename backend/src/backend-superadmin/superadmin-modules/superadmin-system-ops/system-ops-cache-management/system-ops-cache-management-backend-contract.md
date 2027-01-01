# `system-ops-cache-management` — Backend API Contract

Prefix: `/api/v1/superadmin/system-ops/infrastructure` | Guard: `Roles(UserRole.SUPERADMIN)` + `@ApiBearerAuth('jwt')`

| Method | Path | Idempotent | RAG | Status | Response `data` |
|---|---|---|---|---|---|
| `GET` | `/redis` | No | Yes | `200` | `{ status, memoryUsagePercent, hitRatioPercent, totalKeysCached, uptimeHours }` |
| `GET` | `/tenants` | No | Yes | `200` | `Array<{ id, name }>` |
| `POST` | `/redis/flush-global` | Yes (UUIDv4) | No | `200` / `409` / `503` | `null` |
| `POST` | `/redis/flush-tenant` | Yes (UUIDv4) | No | `200` / `404` / `409` / `503` | `null` |

*(Ownership note: Node/uptime/API-health endpoints remain reserved for Unit 29 `system-ops-infrastructure`.)*
