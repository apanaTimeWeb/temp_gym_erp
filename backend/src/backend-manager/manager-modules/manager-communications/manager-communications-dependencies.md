# Domain Dependencies — `manager-communications`

## Consumed Host Infrastructure (`5/7` budget — `communications-automations`)
- `TenantContextService` (`@/infrastructure/context/tenant-context.service`)
- `TenantDataSourceManagerService` (`@/infrastructure/database/tenant-datasource-manager.service`)
- `UnitOfWorkService` (`@/infrastructure/database/unit-of-work.service`)
- `IdempotencyService` (`@/infrastructure/redis/idempotency.service`)
- `RedisCacheService` (`@/infrastructure/redis/redis-cache.service`)

## Same-DB Read-Only References (`TENANT_DB`)
- `campaign_templates` (optional `templateId` gym/branch ownership check — `communications-automations`)
- `members`, `member_subscriptions`, `membership_plans`, `tenant_settings` (`communications-churn-recovery`)
- `members`, `member_subscriptions`, `tenant_settings` (`communications-compose`)
- `manager_campaigns`, `tenant_settings` (`communications-history` — read-only)
- `notifications`, `tenant_settings` (`notifications-inbox`; `notifications` singly owned by `admin-communication`)

## Emitted Outbox Events
- `COMM.AUTOMATION.CREATED`
- `COMM.AUTOMATION.UPDATED`
- `COMM.AUTOMATION.DELETED`
- `COMM.CHURN_RECOVERY.WIN_BACK_REQUESTED`
- `COMM.CAMPAIGN.QUEUED`
- `COMM.NOTIFICATION.READ` (shared w/ admin)
- `COMM.NOTIFICATION.READ_ALL` (shared w/ admin)
- `COMM.NOTIFICATION.DELETED`

## Sibling Module Imports
- None (`0`).
