# Operations Leave Requests — Frozen API & Event Contract

| Method | Path | Idempotent | Success | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/v1/trainer/trainer_schedule/leaves` | No | `200 OK` | `TrainerLeaveRequest[]` + `meta: PaginationMeta` (or `?format=rag`) |
| `POST` | `/api/v1/trainer/trainer_schedule/leaves` | Yes (`Idempotency-Key`) | `201 Created` | `TrainerLeaveRequest` |
| `DELETE` | `/api/v1/trainer/trainer_schedule/leaves/:id` | Yes (`Idempotency-Key`) | `200 OK` | `null` |

## Emitted Events (`EVENT_REGISTRY.TRAINER`)
- `TRAINER_LEAVES.LEAVE.CREATED`
- `TRAINER_LEAVES.LEAVE.WITHDRAWN`

## Error Codes (`TRAINER_LEAVES.*`)
- `UNAUTHENTICATED` (`401`)
- `STAFF_MISSING` (`404`)
- `INVALID_DATE_RANGE` (`400`)
- `DATE_OVERLAP` (`409`)
- `LEAVE_NOT_FOUND` (`404`)
- `FORBIDDEN_LEAVE` (`403`)
- `CANNOT_WITHDRAW` (`409`)
