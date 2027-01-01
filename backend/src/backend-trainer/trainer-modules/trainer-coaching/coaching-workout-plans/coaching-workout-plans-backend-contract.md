# Backend Contract — `coaching-workout-plans`

## REST Endpoints (`/api/v1/trainer/trainer_workout`)
| Method | Path | Auth / Role | Idempotent | Success | Response Data |
|---|---|---|---|---|---|
| `GET` | `/workouts` | JWT + `TRAINER` | No | `200 OK` | `{ workouts, total, page, limit, sortBy, sortDirection }` + `PaginationMeta` (`?format=rag`) |
| `GET` | `/assigned-members` | JWT + `TRAINER` | No | `200 OK` | `Array<{ id, name }>` (`?format=rag`) |
| `POST` | `/workouts` | JWT + `TRAINER` | Yes (`UUIDv4`) | `201 Created` | `TrainerWorkoutPlanWireData` |
| `PATCH` | `/workouts/:id` | JWT + `TRAINER` | Yes (`UUIDv4`) | `200 OK` | `TrainerWorkoutPlanWireData` |
| `POST` | `/workouts/:id/assign` | JWT + `TRAINER` | Yes (`UUIDv4`) | `200 OK` | `{ workoutPlanId, assignedMemberIds }` |
| `DELETE` | `/workouts/:id` | JWT + `TRAINER` | Yes (`UUIDv4`) | `200 OK` | `null` |

## Emitted Events (`EVENT_REGISTRY.TRAINER`)
- `TRAINER_WORKOUT_PLANS.WORKOUT.CREATED`
- `TRAINER_WORKOUT_PLANS.WORKOUT.UPDATED`
- `TRAINER_WORKOUT_PLANS.WORKOUT.ASSIGNED`
- `TRAINER_WORKOUT_PLANS.WORKOUT.DELETED`

## Error Codes (`DOMAIN.ENTITY.REASON`)
`TRAINER_WORKOUT_PLANS.AUTH.REQUIRED`, `TRAINER_WORKOUT_PLANS.AUTH.STAFF_PROFILE_MISSING`, `TRAINER_WORKOUT_PLANS.ITEM.NOT_FOUND`, `TRAINER_WORKOUT_PLANS.ITEM.DUPLICATE_TITLE`, `TRAINER_WORKOUT_PLANS.ITEM.INACTIVE`, `TRAINER_WORKOUT_PLANS.FIELD.INVALID_LEVEL`, `TRAINER_WORKOUT_PLANS.FIELD.INVALID_DATE_RANGE`, `TRAINER_WORKOUT_PLANS.FIELD.EXERCISES_REQUIRED`, `TRAINER_WORKOUT_PLANS.ASSIGN.MEMBER_NOT_ASSIGNED`.
