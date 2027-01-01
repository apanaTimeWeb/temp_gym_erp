# `admin-gyms` — Dependencies Map (`Rule 49`)

## Database Placement & Ownership (`Rule 39A` / `Rule 39B`)
- **Database Target**: `TENANT_DB`
- **Owned Table**: `branches` (`gyms-branches-directory/`) — logical `gym_id` -> `MASTER_DB.platform_gyms.id` (no cross-DB FK).
- **Same-DB Read-Only Dependencies (`gyms-branches-directory/`)**:
  - `payments`, `payment_refunds` (owned by `admin-finance/finance-payments`)
  - `expenses` (owned by `admin-finance/finance-expenses`)
  - `members` (owned by `admin-members/members-directory`)
  - `member_subscriptions` (owned by `manager-membership-plans/membership-lifecycle`)
  - `membership_plans` (owned by `admin-billing/billing-plans-catalog`)
  - `branch_staff`, `staff` (owned by `admin-hr/hr-staff-management`)
  - `trainer_shifts` (owned by `manager-schedule-personal-training/trainer-schedule`)
  - `attendance_records` (owned by `admin-attendance/attendance-dashboard`)

## Runtime Event Dependencies
- `gyms-branches-directory/`: None emitted, none consumed (read-only).
- `gyms-comparison/`: None emitted, none consumed (read-only). Same-DB read-only joins: `tenant_settings`, `branches`, `payments`, `payment_refunds`, `expenses`, `payrolls`, `members`, `branch_staff`, `staff`, `attendance_records`. Core infra slots: `3/7` (`TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`).
- `gyms-health-alerts-monitoring/`: Emits `GYMS.HEALTH_ALERT.DISMISSED` (`events_outbox`). Same-DB read-only join: `branches`. Core infra slots: `5/7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`).

## Sibling TypeScript Coupling
- **NONE** — verified by ESLint `boundaries/element-types`.
