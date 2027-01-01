# AI Repair Scope & Boundary Contract: `system-ops-jobs`

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/**`

## 2. Consumed Core Contracts (Budget `6/7`)
Declared in `contracts/required-core-contracts.json`:
1. `MasterDataSourceProvider`
2. `UnitOfWorkService`
3. `IdempotencyService`
4. `TenantContextService`
5. `EventsOutboxEntity`
6. `AuditLogEntity`

## 3. Ownership & Exports
- **Role:** `superadmin` | **Domain:** `superadmin-system-ops` (`4/6`) | **Database:** `MASTER_DB` (`events_outbox` managed operationally; zero DDL)
- **Owned Routes (`/api/v1/superadmin/system-ops/jobs`):** `GET /`, `GET /queue-health`, `POST /retry-all`, `POST /clear-completed`, `POST /bulk-retry`, `POST /bulk-delete`, `POST /:id/retry`, `POST /:id/cancel`, `DELETE /:id`
- **Exports:** strictly `[]` on leaf and aggregator
- **Outbox Events:** None (no self-referential outbox emission on `events_outbox` management)
