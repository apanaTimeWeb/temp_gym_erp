# Backend Contract — `coaching-sessions`

## REST Endpoints (`/api/v1/trainer`)
| Method | Path | Auth / Role | Idempotent | Success | Response Data |
|---|---|---|---|---|---|
| `GET` | `/sessions` | JWT + `TRAINER` | No | `200 OK` | `TrainerSessionWireData[]` (`?format=rag`) |
| `GET` | `/trainer_sessions/members` | JWT + `TRAINER` | No | `200 OK` | `TrainerSessionMemberWireData[]` (`?format=rag`) |
| `GET` | `/trainer_sessions/booking-requests` | JWT + `TRAINER` | No | `200 OK` | `[]` (`CONTRACT_MISSING`, `?format=rag`) |
| `POST` | `/sessions` | JWT + `TRAINER` | Yes (`UUIDv4`) | `201 Created` | `TrainerSessionWireData` |
| `PATCH` | `/trainer_sessions/:id` | JWT + `TRAINER` | Yes (`UUIDv4`) | `200 OK` | `TrainerSessionWireData` |
| `DELETE` | `/trainer_sessions/:id` | JWT + `TRAINER` | Yes (`UUIDv4`) | `200 OK` | `null` |
| `POST` | `/trainer_sessions/:id/attendance` | JWT + `TRAINER` | Yes (`UUIDv4`) | `200 OK` | `null` (empty body = No Show, `memberIds[]` = Completed) |
| `POST` | `/trainer_sessions/booking-requests/:id/accept` | JWT + `TRAINER` | Yes (`UUIDv4`) | `404 Not Found` | `CONTRACT_MISSING` |
| `POST` | `/trainer_sessions/booking-requests/:id/decline` | JWT + `TRAINER` | Yes (`UUIDv4`) | `404 Not Found` | `CONTRACT_MISSING` |

## Emitted Events (`EVENT_REGISTRY.TRAINER`)
- `TRAINER_SESSIONS.SESSION.{CREATED,UPDATED,CANCELLED,COMPLETED,NO_SHOW}`
