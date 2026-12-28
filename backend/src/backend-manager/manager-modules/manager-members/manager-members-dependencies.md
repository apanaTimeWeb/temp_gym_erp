# Domain Dependencies — `manager-members`

## Consumed Host Infrastructure (`<=7` budget per submodule)
- `members-directory` (`5/7`): `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `AesEncryptionService`

## Same-DB Table References (`TENANT_DB`)
- `members` (singly owned by `admin-members/members-directory`, Rule 39A)
- `branches`, `staff`, `membership_plans`, `member_subscriptions`, `payments`, `attendance_records`, `diet_plans`, `assigned_diet_plans`, `workout_plans`, `assigned_workout_plans`, `tenant_settings`
- `events_outbox`, `audit_logs`, `idempotency_keys`

## Emitted Outbox Events
- `MEMBERS.MEMBER.{CREATED,UPDATED,DELETED,RENEWED}`
- `MEMBERS.PAYMENT.RECORDED`
- `MEMBERS.DIET_PLAN.ASSIGNED`
- `MEMBERS.WORKOUT_PLAN.ASSIGNED`

## Sibling Module Imports
- None (`0`).
