# Backend Contract — `coaching-individual-progress`

## REST Endpoints (`/api/v1/trainer/trainer_progress_tracking`)
| Method | Path | Auth / Role | Idempotent | Success | Response Data |
|---|---|---|---|---|---|
| `GET` | `/members` | JWT + `TRAINER` | No | `200 OK` | `Array<{ id, name }>` (`?format=rag`) |
| `GET` | `/:memberId/entries` | JWT + `TRAINER` | No | `200 OK` | `{ entries, total, page, limit }` + `PaginationMeta` (`?format=rag`) |
| `GET` | `/:memberId/summary` | JWT + `TRAINER` | No | `200 OK` | `ProgressSummaryWireData` (`?format=rag`) |
| `POST` | `/:memberId/entries` | JWT + `TRAINER` | Yes (`UUIDv4`) | `201 Created` | `ProgressEntryWireData` |
| `PATCH` | `/:memberId/entries/:entryId` | JWT + `TRAINER` | Yes (`UUIDv4`) | `200 OK` | `ProgressEntryWireData` |
| `DELETE` | `/:memberId/entries/:entryId` | JWT + `TRAINER` | Yes (`UUIDv4`) | `200 OK` | `null` |

## Emitted Events (`EVENT_REGISTRY.TRAINER`)
- `TRAINER_PROGRESS.ENTRY.{CREATED,UPDATED,DELETED}`
