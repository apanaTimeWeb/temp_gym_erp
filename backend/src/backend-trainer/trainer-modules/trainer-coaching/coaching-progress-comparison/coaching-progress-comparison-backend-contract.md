# Backend Contract — `coaching-progress-comparison`

## REST Endpoints (`/api/v1/trainer/trainer_progress_comparison`)
| Method | Path | Auth / Role | Idempotent | Success | Response Data |
|---|---|---|---|---|---|
| `GET` | `/members` | JWT + `TRAINER` | No | `200 OK` | `Array<{ id, name }>` (`?format=rag`) |
| `GET` | `/snapshots?memberIds=u1,u2` | JWT + `TRAINER` | No | `200 OK` | `ComparisonMemberSnapshotWireData[]` (`?format=rag`) |

Note: Unit 10 continues owning `/api/v1/trainer/trainer_progress_tracking/*` without route collision.
