# `system-ops-infrastructure` — Backend API Contract

Prefix: `/api/v1/superadmin/system-ops/infrastructure` | Guard: `Roles(UserRole.SUPERADMIN)` + `@ApiBearerAuth('jwt')`

| Method | Path | Idempotent | RAG | Status | Response `data` |
|---|---|---|---|---|---|
| `GET` | `/` (`?statusFilter=`) | No | Yes | `200` | `InfrastructureNodeWire[]` |
| `GET` | `/uptime-history` | No | Yes | `200` | `InfrastructureUptimePointWire[]` (`[]` honestly without TSDB) |
| `GET` | `/api-health` | No | Yes | `200` | `{ summary, endpoints, incidents }` |

*(Ownership note: `/redis`, `/tenants`, `/redis/flush-global`, and `/redis/flush-tenant` are owned strictly by Unit 28 `system-ops-cache-management`.)*
