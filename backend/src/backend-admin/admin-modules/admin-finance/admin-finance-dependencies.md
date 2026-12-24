# Domain: `admin-finance` — Dependencies

## `finance-staff-ledger-management`
- **Host Core Infra (3/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.
- **Same-DB Read-Only Joins:** `staff`, `branches`, `payrolls`, `staff_dues`, `tenant_settings`.
- **Sibling Module Coupling:** NONE.

## `finance-payments`
- **Host Core Infra (3/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.
- **Same-DB Read-Only Joins:** `members`, `member_subscriptions`, `membership_plans`, `branches`.
- **Sibling Module Coupling:** NONE (`summary` stays owned by `finance-summary`).

## `finance-expenses`
- **Host Core Infra (3/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.
- **Same-DB Read-Only Joins:** `branches`.
- **Sibling Module Coupling:** NONE (`summary` stays owned by `finance-summary`, `payments` stays in `finance-payments`).

## `finance-payouts-management`
- **Host Core Infra (3/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.
- **Same-DB Read-Only Joins:** `branches`, `payments`, `payrolls`, `expenses`, `tenant_settings`.
- **Sibling Module Coupling:** NONE.

## `finance-payroll-management`
- **Host Core Infra (5/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`.
- **Same-DB Read-Only Joins:** `staff`, `branches`.
- **Emitted Outbox Events:** `PAYROLL.RECORD.CREATED`, `PAYROLL.RECORD.UPDATED`, `PAYROLL.RECORD.PAID`.
- **Sibling Module Coupling:** NONE (zero direct writes to `ledger_entries`).

## `finance-salary-advance-management`
- **Host Core Infra (5/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`.
- **Same-DB Read-Only Lookup:** `staff`.
- **Emitted Outbox Events:** `FINANCE.ADVANCE.CREATED`.
- **Sibling Module Coupling:** NONE (zero direct writes to `ledger_entries` or `staff`).

## `finance-staff-dues-management`
- **Host Core Infra (5/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`.
- **Same-DB Read-Only Lookup:** `staff`.
- **Emitted Outbox Events:** `FINANCE.STAFF_DUE.PAID`.
- **Sibling Module Coupling:** NONE (zero direct writes to `ledger_entries` or `staff`).

## `finance-branch-profit-and-loss`
- **Host Core Infra (3/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.
- **Same-DB Read-Only Tables (`TENANT_DB`):** `branches`, `tenant_settings`, `payments`, `payment_refunds`, `expenses`, `member_subscriptions`, `pt_assignments`, `store_orders`.
- **Emitted Outbox Events:** NONE (read-only).
- **Sibling Module Coupling:** NONE.

## `finance-payroll-report`
- **Host Core Infra (3/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.
- **Same-DB Read-Only Tables (`TENANT_DB`):** `branches`, `tenant_settings`, `staff`, `payrolls`, `salary_advances`.
- **Emitted Outbox Events:** NONE (read-only).
- **Sibling Module Coupling:** NONE.

## `finance-plan-revenue-analytics`
- **Host Core Infra (3/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.
- **Same-DB Read-Only Tables (`TENANT_DB`):** `membership_plans`, `member_subscriptions`, `tenant_settings`.
- **Emitted Outbox Events:** NONE (read-only).
- **Sibling Module Coupling:** NONE.

## `finance-profit-and-loss-report`
- **Host Core Infra (3/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.
- **Same-DB Read-Only Tables (`TENANT_DB`):** `branches`, `tenant_settings`, `payments`, `payment_refunds`, `member_subscriptions`, `store_orders`, `payrolls`, `expenses`.
- **Emitted Outbox Events:** NONE (read-only).
- **Sibling Module Coupling:** NONE.

## `finance-revenue-report`
- **Host Core Infra (3/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.
- **Same-DB Read-Only Tables (`TENANT_DB`):** `branches`, `tenant_settings`, `payments`, `payment_refunds`, `expenses`, `payrolls`, `member_subscriptions`, `membership_plans`, `members`, `attendance_records`.
- **Emitted Outbox Events:** NONE (read-only).
- **Sibling Module Coupling:** NONE.

## `finance-summary`
- **Host Core Infra (3/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.
- **Same-DB Read-Only Tables (`TENANT_DB`):** `tenant_settings`, `branches`, `payments`, `payment_refunds`, `expenses`, `payrolls`.
- **Emitted Outbox Events:** NONE (read-only).
- **Sibling Module Coupling:** NONE.
