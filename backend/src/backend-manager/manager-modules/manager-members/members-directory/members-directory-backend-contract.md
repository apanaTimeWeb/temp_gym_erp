# Contract — `manager-members/members-directory`

## 1. HTTP Endpoints (1:1 Parity — 17 Endpoints)
- **GET (10):** `/`, `/stats`, `/export`, `/plans`, `/trainers`, `/diet-plans`, `/workouts`, `/:id/attendance`, `/:id/payments`, `/:id` (static routes strictly before `:id`; `?format=rag` on list/export/stats/detail)
- **Mutations (7, all `@Idempotent()` UUIDv4):** `POST /`, `PATCH /:id`, `DELETE /:id`, `POST /:id/renew`, `POST /:id/payments`, `POST /:id/diet-plans`, `POST /:id/workouts`

## 2. Owned / Referenced Tables
- **0 owned tables.** Reuses `members`, `branches`, `staff`, `membership_plans`, `member_subscriptions`, `payments`, `attendance_records`, `diet_plans`, `assigned_diet_plans`, `workout_plans`, `assigned_workout_plans`, `tenant_settings`.

## 3. Outbox Events (`EVENT_REGISTRY.MANAGER`)
`MEMBERS.MEMBER.{CREATED,UPDATED,DELETED,RENEWED}`, `MEMBERS.PAYMENT.RECORDED`, `MEMBERS.DIET_PLAN.ASSIGNED`, `MEMBERS.WORKOUT_PLAN.ASSIGNED`.

## 4. Documented Conflicts & Notes
- `SOURCE_CONFLICT` (`status`): DB `members_status_enum` (`ACTIVE|FROZEN|EXPIRED|INACTIVE|BLACKLISTED`) vs FE (`ACTIVE|PENDING|EXPIRED|FROZEN|SUSPENDED|BANNED`) — bridged deterministically (`PENDING` = `ACTIVE` w/ `cached_due_minor > 0`, `SUSPENDED <-> INACTIVE`, `BANNED <-> BLACKLISTED`).
- `CONTRACT_MISSING`: `freezeUntil` is accepted in `PATCH` DTO; `member_subscriptions.freeze_until` exists while `members` has no `freeze_until` column.
- `DEFERRED_TO_HOST_RUNTIME`: Live PostgreSQL SQL execution and Redis `SETNX` / PG `idempotency_keys` concurrency test.
