# Operations Trainer Attendance — Frozen API & Event Contract

| Method | Path | Idempotent | Success | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/v1/trainer/attendance` | No | `200 OK` | `{ attendance[], total, page, limit }` + `meta: PaginationMeta` (or `?format=rag`) |
| `GET` | `/api/v1/trainer/trainer_attendance/stats` | No | `200 OK` | `{ totalCheckIns, memberCheckIns, staffCheckIns }` (or `?format=rag`) |
| `GET` | `/api/v1/trainer/trainer_attendance/today-stats` | No | `200 OK` | `{ totalCheckIns, memberCheckIns, staffCheckIns }` (or `?format=rag`) |
| `GET` | `/api/v1/trainer/trainer_attendance/members-basic` | No | `200 OK` | `Array<{ id, name, phone? }>` (or `?format=rag`) |
| `POST` | `/api/v1/trainer/attendance` | Yes (`Idempotency-Key`) | `201 Created` | `null` (`isSelfCheckIn: true`) or `TrainerAttendanceRecord` |
| `POST` | `/api/v1/trainer/trainer_attendance/checkout/:staffId` | Yes (`Idempotency-Key`) | `200 OK` | `null` |

## Emitted Events (`EVENT_REGISTRY.TRAINER`)
- `TRAINER_ATTENDANCE.STAFF.CHECKED_IN`
- `TRAINER_ATTENDANCE.STAFF.CHECKED_OUT`
- `TRAINER_ATTENDANCE.RECORD.CREATED`

## Error Codes (`TRAINER_ATTENDANCE.*`)
- `UNAUTHENTICATED` (`401`)
- `STAFF_MISSING` (`404`)
- `FORBIDDEN_SCOPE` (`403`)
- `MEMBER_NOT_FOUND` (`404`)
- `MEMBER_NOT_ASSIGNED` (`403`)
- `INVALID_PAYLOAD` (`400`)
- `INVALID_TIME_RANGE` (`400`)
- `ALREADY_CHECKED_IN` (`409`)
- `OPEN_RECORD_NOT_FOUND` (`404`)
- `ALREADY_CHECKED_OUT` (`409`)
