# Domain Dependencies — `manager-membership-plans`

## Consumed Host Infrastructure (`5/7` budget)
- `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`.

## Same-DB Cross-Role References (`TENANT_DB`, NO duplicate entities/DDL)
- `membership_plans` (owned by `admin-billing/billing-plans-catalog`)
- `members` (owned by `admin-members/members-directory`)
- `tenant_settings` (`business_timezone` read-only lookup)

## Emitted Outbox Events
- `MEMBERSHIP.PLAN.{CREATED,UPDATED,DELETED}`
- `MEMBERSHIP.CHANGE_REQUEST.CREATED`
- `MEMBERSHIP.SUBSCRIPTION.{ACTIVATED,RENEWED,FROZEN}`

## Sibling Module Imports
- None (`0`).
