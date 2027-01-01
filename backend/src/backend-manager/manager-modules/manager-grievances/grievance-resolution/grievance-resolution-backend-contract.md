# Frozen API & Event Contract — `manager-grievances/grievance-resolution`

## Base Route
- **Backend Base Path (Rule 26):** `/api/v1/manager/grievance`
- **Known Frontend Drift (`FRONTEND_CHANGE_REQUIRED` / `CONFIG_DRIFT`):** `frontend/src/app/frontend_manager/manager_grievances/grievance_resolution/config/manager_grievance_resolution.url_config.ts` uses `/manager/grievance` (without `/api/v1`).

## Endpoints
| Method | Path | Idempotency-Key | `?format=rag` | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/v1/manager/grievance/stats` | No | Yes | `GrievanceStatsWire` |
| `GET` | `/api/v1/manager/grievance` | No | Yes | `GrievanceTicketWire[]` (+ `meta: PaginationMeta`) |
| `GET` | `/api/v1/manager/grievance/:id` | No | Yes | `GrievanceTicketWire` |
| `POST` | `/api/v1/manager/grievance` | Required (UUIDv4) | No | `GrievanceTicketWire` (`201`) |
| `POST` | `/api/v1/manager/grievance/:id/resolve` | Required (UUIDv4) | No | `GrievanceTicketWire` (`200`) |
| `PATCH` | `/api/v1/manager/grievance/:id` | Required (UUIDv4) | No | `GrievanceTicketWire` (`200`) |
| `DELETE` | `/api/v1/manager/grievance/:id` | Required (UUIDv4) | No | `{ id: string }` (`200`) |

## Wire Schema (`GrievanceTicketWire`)
```json
{
  "id": "33333333-3333-4333-8333-333333333333",
  "memberId": "44444444-4444-4444-8444-444444444444",
  "memberName": "Rahul Sharma",
  "category": "HYGIENE",
  "subject": "Washroom smells bad and no handwash",
  "issue": "Washroom smells bad and no handwash",
  "status": "OPEN",
  "loggedAt": "2026-12-20T08:30:00.000Z",
  "resolvedAt": "2026-12-21T12:00:00.000Z",
  "resolutionNote": "Cleaned and restocked handwash."
}
```
Note: `memberId`, `resolvedAt`, and `resolutionNote` are omitted when null.

## Emitted Durable Events (`events_outbox`)
- `GRIEVANCES.TICKET.CREATED` (v1)
- `GRIEVANCES.TICKET.UPDATED` (v1)
- `GRIEVANCES.TICKET.RESOLVED` (v1)
- `GRIEVANCES.TICKET.DELETED` (v1)
