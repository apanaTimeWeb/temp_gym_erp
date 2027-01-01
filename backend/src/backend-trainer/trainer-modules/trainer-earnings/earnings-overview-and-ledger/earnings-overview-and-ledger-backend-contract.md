# Earnings Overview And Ledger — Frozen API & Event Contract

| Method | Path | Idempotent | Success | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/v1/trainer/earnings` | No | `200 OK` | `{ kpis, pendingPayouts[], history[], historyTotal, historyPage, historyLimit, totalPages }` + `meta: PaginationMeta` (or `?format=rag`) |
| `GET` | `/api/v1/trainer/trainer_earnings/kpis` | No | `200 OK` | `TrainerEarningsKpis` (or `?format=rag`) |
| `GET` | `/api/v1/trainer/trainer_earnings/pending` | No | `200 OK` | `TrainerEarningsPendingPayout[]` (or `?format=rag`) |
| `GET` | `/api/v1/trainer/trainer_earnings/history` | No | `200 OK` | `TrainerEarningsHistoryRow[]` + `meta: PaginationMeta` (or `?format=rag`) |
| `POST` | `/api/v1/trainer/trainer_earnings/advance-request` | Yes (`Idempotency-Key`) | `201 Created` | `null` |

## Emitted Events (`EVENT_REGISTRY.TRAINER`)
- `TRAINER_EARNINGS.ADVANCE.REQUESTED`

## Error Codes (`TRAINER_EARNINGS.*`)
- `UNAUTHENTICATED` (`401`)
- `STAFF_MISSING` (`404`)
- `INVALID_DATE_RANGE` (`400`)
- `INVALID_AMOUNT` (`400`)
- `INVALID_REASON` (`400`)
- `PENDING_ADVANCE_EXISTS` (`409`)
