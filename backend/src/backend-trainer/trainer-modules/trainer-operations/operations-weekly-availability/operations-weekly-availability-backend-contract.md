# Backend Contract — `operations-weekly-availability`

## REST Endpoints (`/api/v1/trainer`)
| Method | Path | Auth / Role | Idempotent | Success | Response Data |
|---|---|---|---|---|---|
| `GET` | `/schedule` | JWT + `TRAINER` | No | `200 OK` | `{ availability[7], leaves[] }` (`?format=rag`) |
| `PATCH` | `/trainer_schedule/availability` | JWT + `TRAINER` | Yes (`UUIDv4`) | `200 OK` | `availability[7]` (raw 7-item JSON array body) |

## Emitted Events (`EVENT_REGISTRY.TRAINER`)
- `TRAINER_AVAILABILITY.SCHEDULE.UPDATED`
