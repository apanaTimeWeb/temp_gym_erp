# Operations Member Attendance — Frozen API & Event Contract

| Method | Path | Idempotent | Success | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/v1/trainer/trainer_member_attendance` | No | `200 OK` | `{ attendance[], total, page, limit }` + `meta: PaginationMeta` (or `?format=rag`) |
| `GET` | `/api/v1/trainer/trainer_member_attendance/stats` | No | `200 OK` | `{ totalCheckIns, memberCheckIns, staffCheckIns }` (`?date=` / `?range=`, or `?format=rag`) |
| `GET` | `/api/v1/trainer/trainer_member_attendance/today-stats` | No | `200 OK` | `{ totalCheckIns, memberCheckIns, staffCheckIns }` (or `?format=rag`) |
| `GET` | `/api/v1/trainer/trainer_member_attendance/members-basic` | No | `200 OK` | `Array<{ id, name, phone? }>` (or `?format=rag`) |
| `POST` | `/api/v1/trainer/trainer_member_attendance` | Yes (`Idempotency-Key`) | `201 Created` | `MemberAttendanceRecord` |
| `POST` | `/api/v1/trainer/trainer_member_attendance/checkout/:id` | Yes (`Idempotency-Key`) | `200 OK` | `null` |

## Emitted Events (`EVENT_REGISTRY.TRAINER`)
- `TRAINER_MEMBER_ATTENDANCE.RECORD.CREATED`
- `TRAINER_MEMBER_ATTENDANCE.RECORD.CHECKED_OUT`

## Error Codes (`TRAINER_MEMBER_ATTENDANCE.*`)
- `UNAUTHENTICATED` (`401`)
- `STAFF_MISSING` (`404`)
- `MEMBER_NOT_FOUND` (`404`)
- `MEMBER_NOT_ASSIGNED` (`403`)
- `RECORD_NOT_FOUND` (`404`)
- `FORBIDDEN_RECORD` (`403`)
- `INVALID_PAYLOAD` (`400`)
- `INVALID_TIME_RANGE` (`400`)
- `ALREADY_RECORDED` (`409`)
- `ALREADY_CHECKED_OUT` (`409`)
