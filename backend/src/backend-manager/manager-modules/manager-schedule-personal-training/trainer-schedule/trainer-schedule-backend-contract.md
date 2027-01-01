# Frozen API & Event Contract — `trainer-schedule`

| Method | Path | Idempotency-Key | Status | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/v1/manager/schedule` | No | `200` | `{ trainers, kpis }` (`?format=rag`) |
| `GET` | `/api/v1/manager/schedule/shifts/:id` | No | `200` | `TrainerShiftWire` (`?format=rag`) |
| `POST` | `/api/v1/manager/schedule/shifts` | Required (UUIDv4) | `201` | `TrainerShiftWire` |
| `PATCH` | `/api/v1/manager/schedule/shifts/:id` | Required (UUIDv4) | `200` | `TrainerShiftWire` |
| `DELETE` | `/api/v1/manager/schedule/shifts/:id` | Required (UUIDv4) | `200` | `{ id }` |

Events: `SCHEDULE.SHIFT.CREATED`, `SCHEDULE.SHIFT.UPDATED`, `SCHEDULE.SHIFT.DELETED`.
