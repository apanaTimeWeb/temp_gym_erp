# AI Repair Scope & Boundary Contract: `system-ops-infrastructure`

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/**`

## 2. Consumed Core Contracts (Budget `4/7`)
Declared in `contracts/required-core-contracts.json`:
1. `MasterDataSourceProvider`
2. `RedisClientService`
3. `MetricsService`
4. `TenantContextService`

## 3. Ownership & Exports
- **Role:** `superadmin` | **Domain:** `superadmin-system-ops` (`3/6`) | **Database:** `MASTER_DB` (read-only `SELECT 1` + `events_outbox` `FAILED` incidents, zero DDL)
- **Owned Routes (`/api/v1/superadmin/system-ops/infrastructure`):** `GET /`, `GET /uptime-history`, `GET /api-health`
- **Exports:** strictly `[]` on leaf and aggregator
