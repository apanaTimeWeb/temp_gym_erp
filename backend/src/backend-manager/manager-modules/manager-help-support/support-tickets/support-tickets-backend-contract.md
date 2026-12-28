# Frozen API & Event Contract — `manager-help-support/support-tickets`

## Base Route
- **Backend Base Path (1:1 FE Match):** `/api/v1/manager/support-tickets` (zero prefix drift!)

## Endpoints
| Method | Path | Idempotency-Key | `?format=rag` | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/v1/manager/support-tickets/stats` | No | Yes | `SupportTicketKpisWire` |
| `GET` | `/api/v1/manager/support-tickets` | No | Yes | `SupportTicketWire[]` (+ `meta: PaginationMeta`) |
| `GET` | `/api/v1/manager/support-tickets/:id` | No | Yes | `SupportTicketWire` |
| `POST` | `/api/v1/manager/support-tickets` | Required (UUIDv4) | No | `SupportTicketWire` (`201`) |
| `POST` | `/api/v1/manager/support-tickets/:id/reply` | Required (UUIDv4) | No | `SupportTicketWire` (`200`) |
| `PATCH` | `/api/v1/manager/support-tickets/:id` | Required (UUIDv4) | No | `SupportTicketWire` (`200`) |
| `DELETE` | `/api/v1/manager/support-tickets/:id` | Required (UUIDv4) | No | `{ id: string }` (`200`) |

## KPI Schema (`SupportTicketKpisWire`)
```json
{
  "totalTickets": 3,
  "openTickets": 1,
  "inProgressTickets": 1,
  "resolvedTickets": 1
}
```

## Emitted Durable Events (`events_outbox`)
- `SUPPORT.TICKET.CREATED` (v1)
- `SUPPORT.TICKET.REPLIED` (v1)
- `SUPPORT.TICKET.UPDATED` (v1)
- `SUPPORT.TICKET.DELETED` (v1)
