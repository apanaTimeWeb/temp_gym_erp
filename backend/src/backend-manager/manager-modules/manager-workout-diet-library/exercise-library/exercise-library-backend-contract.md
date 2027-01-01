# Frozen API & Event Contract — `exercise-library`
| Method | Path | Idempotency-Key | Status | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/v1/manager/workouts/exercises` | No | `200` | `{ exercises, total }` + `meta` (`?format=rag`) |
| `GET` | `/api/v1/manager/workouts/exercises/:id` | No | `200` | `ExerciseWire` (`?format=rag`) |
| `POST` | `/api/v1/manager/workouts/exercises` | Required | `201` | `ExerciseWire` |
| `PATCH` | `/api/v1/manager/workouts/exercises/:id` | Required | `200` | `ExerciseWire` |
| `DELETE` | `/api/v1/manager/workouts/exercises/:id` | Required | `200` | `{ id }` |
Events: `WORKOUTS.EXERCISE.CREATED`, `WORKOUTS.EXERCISE.UPDATED`, `WORKOUTS.EXERCISE.DELETED`.
