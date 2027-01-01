# AI Repair Scope & Boundary Contract: `hr-staff-management`

## 1. Allowed Writable Scope
- `backend/src/backend-admin/admin-modules/admin-hr/hr-staff-management/**`
- Domain root aggregator & docs: `backend/src/backend-admin/admin-modules/admin-hr/admin-hr.*`
- Minimal host wiring: `backend-admin.module.ts`, `src/database/tenant-runtime-migrations.registry.ts`, `src/core/config/endpoint-sla.registry.ts`, `src/core/event-registry.constants.ts`.
- Frontend (`frontend/**`), sibling `admin-finance/*`, `admin-gyms/*`, external Python E2E, Selenium, and existing user DBs are out of scope.

## 2. Consumed Core Contracts (6 / 7 Budget)
1. `TenantContextService`
2. `TenantDataSourceManagerService`
3. `UnitOfWorkService`
4. `IdempotencyService`
5. `AesEncryptionService`
6. `RedisCacheService`

## 3. Table Ownership & Finance Boundary
- **Owned (RW):** `TENANT_DB.staff` (`1766478480000`, `1766480940000`), `TENANT_DB.branch_staff` (`1766478480000`).
- **Read-Only Same-DB Tables:** `TENANT_DB.branches`, `TENANT_DB.salary_advances`, `TENANT_DB.staff_dues`.
- **Shared Core Append-Only:** `TENANT_DB.audit_logs`, `TENANT_DB.events_outbox`, `TENANT_DB.idempotency_keys`.
- Finance balances (`advanceSalary`, `currentDue`) are strictly read-only integer minor-unit aggregates — forbidden on create/update DTOs.
