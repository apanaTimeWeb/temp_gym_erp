# AI Repair Scope & Boundary Contract: `system-ops-cache-management`

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-cache-management/**`

## 2. Consumed Core Contracts (Budget `7/7`)
Declared in `contracts/required-core-contracts.json`:
1. `MasterDataSourceProvider`
2. `UnitOfWorkService`
3. `IdempotencyService`
4. `TenantContextService`
5. `RedisClientService`
6. `AuditLogEntity`
7. `EventsOutboxEntity`

## 3. Ownership & Exports
- **Role:** `superadmin` | **Domain:** `superadmin-system-ops` (`2/6`) | **Database:** `MASTER_DB` (read-only `platform_gyms`, zero DDL)
- **Owned Routes (`/api/v1/superadmin/system-ops/infrastructure`):** `GET /redis`, `GET /tenants`, `POST /redis/flush-global`, `POST /redis/flush-tenant`
- **Exports:** strictly `[]` on leaf and aggregator
- **Outbox Events:** `SUPERADMIN.CACHE.GLOBAL_FLUSHED`, `SUPERADMIN.CACHE.TENANT_FLUSHED`
