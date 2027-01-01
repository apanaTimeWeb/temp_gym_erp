# Frozen API & Event Contract — `manager-membership-plans/membership-lifecycle`

## Base Route
- **Backend Base Path (1:1 FE Match):** `/api/v1/manager/plans` (zero prefix drift!)

## Endpoints
| Method | Path | Idempotency-Key | `?format=rag` | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/v1/manager/plans/membership-overview` | No | Yes | `{ memberOptions, renewalCandidates }` |
| `GET` | `/api/v1/manager/plans` | No | Yes | `{ plans, total }` (+ `meta: PaginationMeta`) |
| `GET` | `/api/v1/manager/plans/:id` | No | Yes | `PlanWire` |
| `POST` | `/api/v1/manager/plans/change-requests` | Required (UUIDv4) | No | `{ requestId, status: 'PENDING' }` (`201`) |
| `POST` | `/api/v1/manager/plans/membership-activate` | Required (UUIDv4) | No | `{}` (`200`) |
| `POST` | `/api/v1/manager/plans/membership-renew` | Required (UUIDv4) | No | `{}` (`200`) |
| `POST` | `/api/v1/manager/plans/membership-freeze` | Required (UUIDv4) | No | `{}` (`200`) |
| `POST` | `/api/v1/manager/plans` | Required (UUIDv4) | No | `PlanWire` (`201`) |
| `PATCH` | `/api/v1/manager/plans/:id` | Required (UUIDv4) | No | `PlanWire` (`200`) |
| `DELETE` | `/api/v1/manager/plans/:id` | Required (UUIDv4) | No | `{ id: string }` (`200`) |

## Emitted Durable Events (`events_outbox`)
- `MEMBERSHIP.PLAN.{CREATED,UPDATED,DELETED}`
- `MEMBERSHIP.CHANGE_REQUEST.CREATED`
- `MEMBERSHIP.SUBSCRIPTION.{ACTIVATED,RENEWED,FROZEN}`
