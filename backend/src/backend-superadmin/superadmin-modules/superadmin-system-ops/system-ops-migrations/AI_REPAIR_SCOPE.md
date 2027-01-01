# AI Repair Scope & Boundary Contract: `system-ops-migrations`

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/**`

## 2. Consumed Core Contracts (Budget `6/7`)
Declared in `contracts/required-core-contracts.json`:
1. `MasterDataSourceProvider`
2. `UnitOfWorkService`
3. `IdempotencyService`
4. `TenantContextService`
5. `EventsOutboxEntity`
6. `AuditLogEntity`

## 3. Ownership & Exports
- **Role:** `superadmin` | **Domain:** `superadmin-system-ops` (`5/6`) | **Database:** `MASTER_DB`
- **Owned Table:** `platform_tenant_migration_runs` (existing migration `1766478220000`, zero new DDL)
- **Read-Only Foreign Table:** `platform_gyms` (`id`, `gym_name`, `access_status`, `deleted_at` — zero owner PII)
- **Owned Routes (`/api/v1/superadmin/system-ops/migrations`):** `GET /`, `POST /trigger` (`202 Accepted`)
- **Exports:** strictly `[]` on leaf and aggregator
- **Outbox Event:** `SUPERADMIN.MIGRATION.TRIGGERED`
