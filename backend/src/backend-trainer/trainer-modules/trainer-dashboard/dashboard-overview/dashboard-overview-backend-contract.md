# Dashboard Overview — Frozen API & Event Contract

| Method | Path | Idempotent | Success | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/v1/trainer/trainer_dashboard/stats` | No (GET) | `200 OK` | `TrainerDashboardStats` (or `?format=rag`) |

## Emitted Events
- `NONE`

## Error Codes (`TRAINER_DASHBOARD.*`)
- `UNAUTHENTICATED` (`401`)
- `STAFF_MISSING` (`404`)
- `INVALID_DATE_RANGE` (`400`)
