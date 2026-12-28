# Dependencies — `manager-reports-referrals`

## Core Host Contracts Consumed
- `referrals-rewards` (5/7 slots): `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`.

## Same-DB Read-Only Joins
- `TENANT_DB.members` (owner: `admin-members/members-directory`)
- `TENANT_DB.referral_sources` (owner: `admin-sales/sales-overview`)

## Cross-Submodule Events
- Emitted: `REFERRALS.REFERRAL.CREATED`, `REFERRALS.REWARD.CLAIMED`
- Consumed: None
