# Trainer Members Directory & Profile — Backend Contract

## Frozen HTTP Endpoints (1:1 w/ FE `url_config.ts`)
| Method | Route | Guard | Idempotency | Notes |
|---|---|---|---|---|
| `GET` | `/api/v1/trainer/members` | `TRAINER` | No | Paginated assigned roster (`?search=&status=&progressStatus=&page=1&limit=50&sortBy=name&sortDirection=asc&format=json|rag`) |
| `GET` | `/api/v1/trainer/trainer_members/stats` | `TRAINER` | No | `{ total, active, pending, expired }` (`?format=rag`) |
| `GET` | `/api/v1/trainer/trainer_members/broadcast` | `TRAINER` | No | `{ totalCount, ptCount, attentionCount }` (`?format=rag`) |
| `GET` | `/api/v1/trainer/trainer_members/diet-plans` | `TRAINER` | No | `{ dietPlans, total }` (`?format=rag`) |
| `GET` | `/api/v1/trainer/trainer_members/workout-plans` | `TRAINER` | No | `{ workouts, total }` (`?format=rag`) |
| `GET` | `/api/v1/trainer/trainer_members/:id/attendance` | `TRAINER` | No | Current UTC month `[{ day, status }]` (`?format=rag`) |
| `GET` | `/api/v1/trainer/trainer_members/:id/progress` | `TRAINER` | No | Progress log list w/o encrypted medical notes (`?format=rag`) |
| `GET` | `/api/v1/trainer/trainer_members/:id` | `TRAINER` | No | Full assigned member profile + notes (`?format=rag`, masked PII) |
| `POST` | `/api/v1/trainer/trainer_members/broadcast` | `TRAINER` | UUIDv4 | Queues outbox broadcast event, returns `{ recipientCount, audience, channel, sentAt }` |
| `POST` | `/api/v1/trainer/trainer_members/:id/notes` | `TRAINER` | UUIDv4 | Creates `trainer_notes` row, returns refreshed member detail |
| `PATCH` | `/api/v1/trainer/trainer_members/:id` | `TRAINER` | UUIDv4 | Updates allowlisted fields & replaces diet/workout assignment, returns refreshed detail |

## Emitted Domain Events (`EVENT_REGISTRY.TRAINER`)
- `TRAINER_MEMBERS.MEMBER.UPDATED` (v1)
- `TRAINER_MEMBERS.DIET.ASSIGNED` (v1)
- `TRAINER_MEMBERS.WORKOUT.ASSIGNED` (v1)
- `TRAINER_MEMBERS.NOTE.CREATED` (v1)
- `TRAINER_MEMBERS.BROADCAST.REQUESTED` (v1)
