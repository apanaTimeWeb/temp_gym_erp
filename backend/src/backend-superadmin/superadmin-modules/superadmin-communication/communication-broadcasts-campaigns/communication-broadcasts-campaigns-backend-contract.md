# communication-broadcasts-campaigns — Frozen API & Event Contract

## Public HTTP Endpoints (`/api/v1/superadmin/broadcasts`, `UserRole.SUPERADMIN`)

| FE Operation | Method | Path | Idempotent | Response Envelope |
| --- | --- | --- | --- | --- |
| `fetchBroadcasts` | `GET` | `/superadmin/broadcasts` | No | `ApiSuccess<BroadcastWireItem[]>` + `meta` (or `?format=rag` markdown) |
| `fetchTenants` | `GET` | `/superadmin/broadcasts/tenants` | No | `ApiSuccess<{ id, name, plan }[]>` (PII-free) |
| `fetchRecipientCount` | `GET` | `/superadmin/broadcasts/recipient-count` | No | `ApiSuccess<{ count: number }>` |
| `createBroadcast` | `POST` | `/superadmin/broadcasts` | Yes (`Idempotency-Key`) | `201` `ApiSuccess<BroadcastWireItem>` |
| `updateBroadcast` | `PATCH` | `/superadmin/broadcasts/:id` | Yes (`Idempotency-Key`) | `200` `ApiSuccess<BroadcastWireItem>` |
| `deleteBroadcast` | `DELETE` | `/superadmin/broadcasts/:id` | Yes (`Idempotency-Key`) | `200` `ApiSuccess<{}>` |
| `deliverBroadcastToRecipient` | `POST` | `/superadmin/broadcasts/:id/deliveries/:recipientId` | Yes (`Idempotency-Key`) | `200` `ApiSuccess<BroadcastDeliveryResultWireItem>` (`deliveryStatus: 'PENDING'`) |

## Emitted Domain Events (`events_outbox` -> Redis Streams)
- `SUPERADMIN.BROADCAST.CREATED`
- `SUPERADMIN.BROADCAST.UPDATED`
- `SUPERADMIN.BROADCAST.DELETED`
- `SUPERADMIN.BROADCAST.DELIVERY_REQUESTED`
