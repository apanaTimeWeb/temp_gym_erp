# Domain: `admin-billing` — Dependencies

## `billing-plans-catalog`
- **Host Core Infra (5/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`.
- **Same-DB Read-Only Guard:** `member_subscriptions`.
- **Audit & Outbox Writes:** `audit_logs` + `events_outbox` (`BILLING.PLAN.{CREATED,UPDATED,DELETED}`).
- **Sibling Module Coupling:** NONE.

## `billing-coupons-management`
- **Host Core Infra (5/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`.
- **Same-DB Read-Only Lookups:** `branches`, `tenant_settings`, `coupon_redemptions` (real discount sum).
- **Audit & Outbox Writes:** `audit_logs` + `events_outbox` (`BILLING.COUPON.{CREATED,UPDATED,TOGGLED,DELETED}`).
- **Sibling Module Coupling:** NONE.

## `billing-subscription-payment-methods`
- **Host Core Infra (5/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`.
- **Owned Table:** `tenant_payment_methods` (zero sibling table reads/writes).
- **Audit & Outbox Writes:** `audit_logs` + `events_outbox` (`BILLING.PAYMENT_METHOD.{DEFAULT_SET,REMOVED}`).
- **Sibling Module Coupling:** NONE.

## `billing-subscription-invoices`
- **Host Core Infra (3/7 slots):** `TenantContextService`, `MasterDataSourceProvider`, `RedisCacheService`.
- **Same-DB Read-Only Joins (`MASTER_DB`):** `platform_saas_invoices`, `platform_saas_subscriptions`, `platform_saas_plans`.
- **Sibling Module Coupling:** NONE.

## `billing-subscription-plans`
- **Host Core Infra (5/7 slots):** `TenantContextService`, `MasterDataSourceProvider`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`.
- **Same-DB Reads/Workflow Writes (`MASTER_DB`):** `platform_saas_plans`, `platform_saas_subscriptions`, `platform_saas_plan_upgrade_requests`.
- **Audit & Outbox Writes:** `audit_logs` + `events_outbox` (`BILLING.SUBSCRIPTION.UPGRADE_REQUESTED`).
- **Sibling Module Coupling:** NONE.

## `billing-subscriptions-overview`
- **Host Core Infra (6/7 slots):** `TenantContextService`, `MasterDataSourceProvider`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`.
- **Same-DB Reads/Workflow Writes:** `MASTER_DB.platform_saas_{subscriptions,plans,invoices}` + read-only `TENANT_DB.branches`.
- **Audit & Outbox Writes:** `audit_logs` + `events_outbox` (`BILLING.SUBSCRIPTION.AUTO_RENEW_TOGGLED`).
- **Sibling Module Coupling:** NONE.

## `billing-usage-analytics`
- **Host Core Infra (6/7 slots):** `TenantContextService`, `MasterDataSourceProvider`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`.
- **Same-DB Reads/Workflow Writes:** `MASTER_DB.platform_saas_{subscriptions,plans,plan_upgrade_requests}` + `MASTER_DB.platform_usage_meters` + read-only `TENANT_DB.{members,staff,branches}`.
- **Audit & Outbox Writes:** `audit_logs` + `events_outbox` (`BILLING.USAGE.UPGRADE_REQUESTED`).
- **Sibling Module Coupling:** NONE.
