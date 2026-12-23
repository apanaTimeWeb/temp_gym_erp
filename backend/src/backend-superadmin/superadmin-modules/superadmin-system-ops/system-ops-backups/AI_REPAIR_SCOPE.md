# AI Repair Scope & Boundary Contract: `system-ops-backups`

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/**`
- Strictly prohibited from creating or modifying files outside this folder without host approval.

## 2. Consumed Core Contracts (Budget `7/7`)
Declared in `contracts/required-core-contracts.json`:
1. `MasterDataSourceProvider`
2. `UnitOfWorkService`
3. `IdempotencyService`
4. `TenantContextService`
5. `S3StorageService`
6. `AuditLogEntity`
7. `EventsOutboxEntity`

## 3. Ownership & Exports
- **Role:** `superadmin` | **Domain:** `superadmin-system-ops` (`1/6`) | **Database:** `MASTER_DB`
- **Owned Tables:** `platform_backup_schedules`, `platform_backups`, `platform_backup_restore_runs`
- **Read-Only Foreign Tables:** `platform_gyms` (`gym_name`, `db_name`), `users` (FK target only)
- **Exports:** strictly `[]` on leaf and domain aggregator
- **Outbox Events:** `SUPERADMIN.BACKUP_SCHEDULE.UPDATED`, `SUPERADMIN.BACKUP.TRIGGERED`, `SUPERADMIN.BACKUP.RESTORE_REQUESTED`

## 4. Host Verification Commands
- `npm run type-check`
- `npm run build`
- `npm run lint -- --max-warnings=0`
- `npm run format:check`
- `npm run test:sql-parity`
- `npm run test:encoding`
- `npm run locales:merge`
- `npx jest --runInBand src/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups`
