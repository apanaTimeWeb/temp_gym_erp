# Frozen API & Event Contract — `manager-maintenance/maintenance-requests`

## Base Route
- **Backend Base Path (Rule 26):** `/api/v1/manager/maintenance`
- **Known Frontend Drifts (`CONFIG_DRIFT` / `FRONTEND_CHANGE_REQUIRED`):**
  1. `manager_maintenance_requests.url_config.ts` uses `/manager/maintenance` without `/api/v1`.
  2. FE sends minor-unit integer as `estimatedCost` without `_minor` suffix or `currency`. Backend accepts both `estimatedCostMinor` and `estimatedCost` (`400` if mismatched) and emits both alongside `currency`.

## Endpoints
| Method | Path | Idempotency-Key | `?format=rag` | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/v1/manager/maintenance/stats` | No | Yes | `MaintenanceStatsWire` |
| `GET` | `/api/v1/manager/maintenance` | No | Yes | `MaintenanceTicketWire[]` (+ `meta: PaginationMeta`) |
| `GET` | `/api/v1/manager/maintenance/:id` | No | Yes | `MaintenanceTicketWire` |
| `POST` | `/api/v1/manager/maintenance` | Required (UUIDv4) | No | `MaintenanceTicketWire` (`201`) |
| `POST` | `/api/v1/manager/maintenance/:id/resolve` | Required (UUIDv4) | No | `MaintenanceTicketWire` (`200`) |
| `PATCH` | `/api/v1/manager/maintenance/:id` | Required (UUIDv4) | No | `MaintenanceTicketWire` (`200`) |
| `DELETE` | `/api/v1/manager/maintenance/:id` | Required (UUIDv4) | No | `{ id: string }` (`200`) |

## Wire Schema (`MaintenanceTicketWire`)
```json
{
  "id": "33333333-3333-4333-8333-333333333333",
  "title": "AC not cooling",
  "equipment": "AC Unit - Cardio Zone",
  "status": "IN_PROGRESS",
  "priority": "HIGH",
  "assignedVendor": "CoolTech Services",
  "estimatedCost": 150000,
  "estimatedCostMinor": 150000,
  "currency": "INR",
  "reportedAt": "2026-12-20T14:30:00.000Z",
  "resolvedAt": "2026-12-22T11:00:00.000Z"
}
```

## Emitted Durable Events (`events_outbox`)
- `MAINTENANCE.TICKET.CREATED` (v1)
- `MAINTENANCE.TICKET.UPDATED` (v1)
- `MAINTENANCE.TICKET.RESOLVED` (v1)
- `MAINTENANCE.TICKET.DELETED` (v1)
