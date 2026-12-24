# AI Repair Scope & Boundary Contract: `security-permissions-management`

## 1. Allowed Writable Scope
- `backend/src/backend-admin/admin-modules/admin-security/security-permissions-management/**`
- Domain root aggregator & docs: `backend/src/backend-admin/admin-modules/admin-security/admin-security.*`
- Minimal host wiring: `backend-admin.module.ts`, `src/database/tenant-runtime-migrations.registry.ts`, `src/core/config/endpoint-sla.registry.ts`, `src/core/event-registry.constants.ts`.
- Frontend (`frontend/**`), external Python E2E, Selenium, sibling `backend-superadmin`, and existing user DBs are out of scope.

## 2. Consumed Core Contracts (6 / 7 Budget)
1. `TenantContextService`
2. `TenantDataSourceManagerService`
3. `MasterDataSourceProvider`
4. `UnitOfWorkService`
5. `IdempotencyService`
6. `RedisCacheService`

## 3. Owned & Read-Only Tables
- **Owned (RW):** `TENANT_DB.tenant_role_permission_overrides` (`1766478420000`), `TENANT_DB.tenant_staff_permission_overrides` (`1766480880000`, same-DB FK -> `staff.id`).
- **Read-Only Sibling:** `TENANT_DB.staff` (owned by `admin-hr/hr-staff-management`).
- **Read-Only Master:** `MASTER_DB.platform_roles`, `MASTER_DB.platform_permissions`, `MASTER_DB.platform_role_permissions`.
- **Shared Core Append-Only:** `TENANT_DB.audit_logs`, `TENANT_DB.events_outbox`, `TENANT_DB.idempotency_keys`.

## 4. Security & External Gaps
- Server-enforced self-modification denial (`403 PERMISSIONS.SELF.MODIFICATION_FORBIDDEN`), protected role denial (`403 PERMISSIONS.ROLE.PROTECTED`), and 19-key catalog allowlist (`400 PERMISSIONS.KEY.UNSUPPORTED`) close backend `ISSUE-230`.
- `FCR-009`..`FCR-012` logged in `backend/FRONTEND_CHANGE_REQUIRED.md` (incl. `superadmin-team` seed gap for `RECEPTIONIST` + 19 keys).
