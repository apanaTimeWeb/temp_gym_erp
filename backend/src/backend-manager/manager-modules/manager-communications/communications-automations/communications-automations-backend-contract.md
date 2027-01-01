# Frozen API & Event Contract — `manager-communications/communications-automations`

## Base Route
- **Backend Base Path (1:1 FE Match):** `/api/v1/manager/communications/automations` (zero prefix drift!)

## Endpoints
| Method | Path | Idempotency-Key | `?format=rag` | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/v1/manager/communications/automations` | No | Yes | `CommAutomationWire[]` (+ `meta: PaginationMeta`) |
| `GET` | `/api/v1/manager/communications/automations/:id` | No | Yes | `CommAutomationWire` |
| `POST` | `/api/v1/manager/communications/automations` | Required (UUIDv4) | No | `CommAutomationWire` (`201`) |
| `PATCH` | `/api/v1/manager/communications/automations/:id` | Required (UUIDv4) | No | `CommAutomationWire` (`200`) |
| `DELETE` | `/api/v1/manager/communications/automations/:id` | Required (UUIDv4) | No | `{ id: string }` (`200`) |

## Wire Schema (`CommAutomationWire`)
```json
{
  "id": "33333333-3333-4333-8333-333333333333",
  "type": "birthday",
  "title": "Birthday Wishes",
  "description": "Automatically send a WhatsApp wish on member birthdays.",
  "enabled": true,
  "channel": "whatsapp",
  "messageTemplate": "Hi {name}, wishing you a very Happy Birthday!",
  "sendTime": "09:00"
}
```

## Emitted Durable Events (`events_outbox`)
- `COMM.AUTOMATION.CREATED` (v1)
- `COMM.AUTOMATION.UPDATED` (v1)
- `COMM.AUTOMATION.DELETED` (v1)
