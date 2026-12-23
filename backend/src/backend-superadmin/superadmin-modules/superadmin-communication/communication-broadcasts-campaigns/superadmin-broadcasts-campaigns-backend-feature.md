# communication-broadcasts-campaigns — Backend Feature Spec

## 1. Purpose
Owns Superadmin platform-wide broadcast campaigns drafting, scheduling, soft-deletion, tenant targeting, and truthful per-gym delivery queueing (`PENDING` + durable outbox event).

## 2. Owned Tables (`MASTER_DB`)
- `platform_broadcasts` (additive forward migration `1766478640000` adds `target_gym_ids`, `sent_at`, `audience`)
- `platform_broadcast_deliveries` (unique active partial index on `(broadcast_id, gym_id)`)

## 3. Authorized Same-DB Reads
- `platform_gyms` (read-only: active PII-free picker `id, gym_name, plan_label`, active recipient count, target UUID verification)
- `events_outbox` (durable transactional insert)
- `audit_logs` (immutable audit insert)

## 4. Endpoints (`/api/v1/superadmin/broadcasts`, `UserRole.SUPERADMIN`)
| Method | Path | Controller | Idempotent | Response |
| --- | --- | --- | --- | --- |
| `GET` | `/` | `SuperadminBroadcastsQueryController` | No | `BroadcastWireItem[]` + `meta` (`?format=rag`) |
| `GET` | `/tenants` | `SuperadminBroadcastsQueryController` | No | `BroadcastTenantWireItem[]` (PII-free) |
| `GET` | `/recipient-count` | `SuperadminBroadcastsQueryController` | No | `{ count: number }` |
| `POST` | `/` | `SuperadminBroadcastsCommandController` | Yes | `201` `BroadcastWireItem` |
| `PATCH` | `/:id` | `SuperadminBroadcastsCommandController` | Yes | `200` `BroadcastWireItem` |
| `DELETE` | `/:id` | `SuperadminBroadcastsCommandController` | Yes | `200` `data: {}` |
| `POST` | `/:id/deliveries/:recipientId` | `SuperadminBroadcastsCommandController` | Yes | `200` `BroadcastDeliveryResultWireItem` (`PENDING`) |

## 5. Events (`EVENT_REGISTRY.SUPERADMIN`)
- `SUPERADMIN.BROADCAST.CREATED`
- `SUPERADMIN.BROADCAST.UPDATED`
- `SUPERADMIN.BROADCAST.DELETED`
- `SUPERADMIN.BROADCAST.DELIVERY_REQUESTED`

## 6. Truthful Delivery Guarantee (Rule 113)
`POST /:id/deliveries/:recipientId` never claims external WhatsApp, SMS, or email messages were delivered. It inserts a `PENDING` delivery row and emits `SUPERADMIN.BROADCAST.DELIVERY_REQUESTED` in the same PostgreSQL transaction. External relay workers (deferred to host runtime) transition rows to `DELIVERED` or `FAILED`.

## 7. Privacy & Security
- `GET /tenants` omits `ownerName` and `phone` (both optional in FE schema).
- All parameterized SQL; `LIKE` metacharacters escaped.
- Blank `scheduledDate: ""` normalized to `undefined`; `SCHEDULED` requires valid timestamp.
