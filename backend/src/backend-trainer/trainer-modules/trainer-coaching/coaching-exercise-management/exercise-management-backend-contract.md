# Trainer Coaching Exercise Management — Backend Contract

## Frozen HTTP Endpoints (1:1 w/ FE `url_config.ts`)
| Method | Route | Guard | Idempotency | Response |
|---|---|---|---|---|
| `GET` | `/api/v1/trainer/trainer_workout/exercises` | `TRAINER` | No | `{ exercises, total, page, limit, sortBy, sortDirection }` + `meta: PaginationMeta` (`?format=rag`) |
| `POST` | `/api/v1/trainer/trainer_workout/exercises` | `TRAINER` | UUIDv4 | `201` created `TrainerExercise` |
| `PATCH` | `/api/v1/trainer/trainer_workout/exercises/:id` | `TRAINER` | UUIDv4 | `200` updated `TrainerExercise` |
| `DELETE` | `/api/v1/trainer/trainer_workout/exercises/:id` | `TRAINER` | UUIDv4 | `200` `data: null` (Rule 29 soft-delete) |

## Emitted Domain Events (`EVENT_REGISTRY.TRAINER`)
- `TRAINER_EXERCISES.EXERCISE.CREATED` (v1)
- `TRAINER_EXERCISES.EXERCISE.UPDATED` (v1)
- `TRAINER_EXERCISES.EXERCISE.DELETED` (v1)
