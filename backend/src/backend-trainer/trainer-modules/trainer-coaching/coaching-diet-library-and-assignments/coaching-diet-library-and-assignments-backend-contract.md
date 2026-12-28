# Backend Contract — `coaching-diet-library-and-assignments`

## REST Endpoints (`/api/v1/trainer/trainer_library`)
| Method | Path | Auth / Role | Idempotent | Success | Response Data |
|---|---|---|---|---|---|
| `GET` | `/diet-plans` | JWT + `TRAINER` | No | `200 OK` | `{ dietPlans, total }` + `PaginationMeta` (`?format=rag`) |
| `GET` | `/assigned-members` | JWT + `TRAINER` | No | `200 OK` | `Array<{ id, name, assignedDietPlanId }>` (`?format=rag`) |
| `POST` | `/diet-plans` | JWT + `TRAINER` | Yes (`UUIDv4`) | `201 Created` | `TrainerDietPlanWireData` |
| `PATCH` | `/diet-plans/:id` | JWT + `TRAINER` | Yes (`UUIDv4`) | `200 OK` | `TrainerDietPlanWireData` |
| `POST` | `/diet-plans/:id/request-deletion` | JWT + `TRAINER` | Yes (`UUIDv4`) | `200 OK` | `TrainerDietPlanWireData` |
| `PATCH` | `/assigned-members/:memberId/diet` | JWT + `TRAINER` | Yes (`UUIDv4`) | `200 OK` | `{ id, name, assignedDietPlanId }` |

## Emitted Events (`EVENT_REGISTRY.TRAINER`)
- `TRAINER_DIET_PLANS.DIET.CREATED`
- `TRAINER_DIET_PLANS.DIET.UPDATED`
- `TRAINER_DIET_PLANS.DIET.DELETION_REQUESTED`
- `TRAINER_DIET_PLANS.DIET.ASSIGNED`

## Error Codes (`DOMAIN.ENTITY.REASON`)
`TRAINER_DIET_PLANS.AUTH.REQUIRED`, `TRAINER_DIET_PLANS.AUTH.STAFF_PROFILE_MISSING`, `TRAINER_DIET_PLANS.ITEM.NOT_FOUND`, `TRAINER_DIET_PLANS.ITEM.DUPLICATE_TITLE`, `TRAINER_DIET_PLANS.ITEM.INACTIVE`, `TRAINER_DIET_PLANS.ITEM.DELETION_ALREADY_REQUESTED`, `TRAINER_DIET_PLANS.ASSIGN.MEMBER_NOT_ASSIGNED`.
