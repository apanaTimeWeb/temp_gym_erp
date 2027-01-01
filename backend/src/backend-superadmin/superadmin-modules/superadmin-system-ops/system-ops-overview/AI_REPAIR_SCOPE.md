# AI Repair Scope & Boundary Contract: `system-ops-overview`

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/**`

## 2. Consumed Core Contracts (Budget `3/7`)
Declared in `contracts/required-core-contracts.json`:
1. `MasterDataSourceProvider`
2. `RedisClientService`
3. `TenantContextService`

## 3. Ownership & Exports
- **Role:** `superadmin` | **Domain:** `superadmin-system-ops` (`6/6 COMPLETE`) | **Database:** `MASTER_DB` (read-only)
- **Read-Only Foreign Tables:** `events_outbox`, `platform_backups`, `platform_tenant_migration_runs` (zero writes, zero DDL, zero PII)
- **Owned Route:** `GET /api/v1/superadmin/system-ops/summary` (`?format=rag`)
- **Exports:** strictly `[]` on leaf and aggregator
- **Outbox Events:** None
