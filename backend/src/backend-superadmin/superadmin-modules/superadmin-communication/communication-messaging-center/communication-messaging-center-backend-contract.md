# communication-messaging-center — Frozen API & Event Contract

## Active HTTP Endpoints (`/api/v1/superadmin/messaging`, `UserRole.SUPERADMIN`)

| FE Operation | Method | Path | Idempotent | Response Envelope |
| --- | --- | --- | --- | --- |
| `fetchMessages` | `GET` | `/superadmin/messaging/messages` | No | `ApiSuccess<TenantMessageWireItem[]>` + `meta` (`?format=rag`) |
| `fetchTenants` | `GET` | `/superadmin/messaging/tenants` | No | `ApiSuccess<{ id, name, plan }[]>` (PII-free) |
| `sendMessage` | `POST` | `/superadmin/messaging/messages` | Yes (`Idempotency-Key`) | `201` `ApiSuccess<TenantMessageWireItem>` (`status: 'QUEUED'`, `sentAt: null`) |

## Emitted Domain Events (`events_outbox` -> Redis Streams)
- `SUPERADMIN.MESSAGE.QUEUED`
