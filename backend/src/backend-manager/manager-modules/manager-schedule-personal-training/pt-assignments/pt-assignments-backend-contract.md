# Frozen API & Event Contract — `pt-assignments`

## Base Path
`/api/v1/manager/pt` (Role: `MANAGER`, Tenant DB: `TENANT_DB`)

## HTTP Endpoints
| Method | Path | Idempotency-Key | Status | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/v1/manager/pt/kpis` | No | `200` | `PtDashboardKpisWire` (`?format=rag`) |
| `GET` | `/api/v1/manager/pt/workload` | No | `200` | `PtTrainerWorkloadWire[]` (`?format=rag`) |
| `GET` | `/api/v1/manager/pt/packages` | No | `200` | `PtPackageWire[]` (`?format=rag`) |
| `GET` | `/api/v1/manager/pt/assignments` | No | `200` | `{ assignments, total, page, limit }` + `meta` (`?format=rag`) |
| `GET` | `/api/v1/manager/pt/assignments/:id` | No | `200` | `PtAssignmentWire` (`?format=rag`) |
| `POST` | `/api/v1/manager/pt/assignments` | Required (UUIDv4) | `201` | `PtAssignmentWire` |
| `PATCH` | `/api/v1/manager/pt/assignments/:id/complete-session` | Required (UUIDv4) | `200` | `PtAssignmentWire` |

## Emitted Durable Events (`events_outbox`)
- `PT.ASSIGNMENT.CREATED` (v1)
- `PT.SESSION.COMPLETED` (v1)
