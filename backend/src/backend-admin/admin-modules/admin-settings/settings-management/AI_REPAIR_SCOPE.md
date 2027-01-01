# AI Repair Scope & Boundary Contract: `settings-management`

## 1. Allowed Writable Scope
- This sub-module directory: `backend/src/backend-admin/admin-modules/admin-settings/settings-management/**`
- Domain root aggregator & docs: `backend/src/backend-admin/admin-modules/admin-settings/admin-settings.*`
- Approved minimal host wiring only: `backend-admin.module.ts`, `src/core/config/endpoint-sla.registry.ts`, `src/core/event-registry.constants.ts`.
- Frontend (`frontend/**`), external Python E2E, Selenium, and existing user DBs are strictly out of scope.

## 2. Consumed Core Contracts (7 / 7 Budget)
Declared in `contracts/required-core-contracts.json`:
1. `TenantContextService` (verified JWT actor + `gymId` + `requestId`)
2. `TenantDataSourceManagerService` (Layer-1 DB-per-tenant connection routing)
3. `MasterDataSourceProvider` (read-only `MASTER_DB` RBAC catalog + gym display name)
4. `UnitOfWorkService` (single-DB transaction + `onAfterCommit` hooks)
5. `IdempotencyService` (UUIDv4 durable PostgreSQL + Redis lock idempotency)
6. `AesEncryptionService` (AES-256-GCM encryption for `apiKey` and `razorpayWebhookSecret`)
7. `RedisCacheService` (masked-only read-through cache + post-commit invalidation)

## 3. Owned & Read-Only Tables
- **Owned (RW):** `TENANT_DB.tenant_settings` (migration `1766478360000-AdminSettings-CreateTenantSettingsTable.ts`).
- **Read-Only Sibling:** `TENANT_DB.tenant_role_permission_overrides` (owned by `admin-security/security-permissions-management`).
- **Read-Only Master:** `MASTER_DB.platform_roles`, `MASTER_DB.platform_permissions`, `MASTER_DB.platform_role_permissions`, `MASTER_DB.platform_gyms`.
- **Shared Core Logs/Outbox (Append-Only):** `TENANT_DB.audit_logs`, `TENANT_DB.events_outbox`, `TENANT_DB.idempotency_keys`.

## 4. Known Contract Gaps (`FCR-*`)
- `FCR-005`..`FCR-008` logged in `backend/FRONTEND_CHANGE_REQUIRED.md`.
- Dedicated 2FA endpoints (`/2fa/status`, `/enable`, `/disable`, `/verify`) remain `CONTRACT_MISSING` (same as FE §18).

## 5. Local Verification Commands
- `npm test -- src/backend-admin/admin-modules/admin-settings/settings-management/`
- `npm run type-check`
- `npm run lint`
- `npm run build`
- `npm run test:sql-parity`
- `npm run test:encoding`
- `npm run locales:merge`
