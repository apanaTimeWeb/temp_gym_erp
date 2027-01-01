# `superadmin-system-ops` — Dependencies & DB Ownership

| Submodule | Owned Tables (`MASTER_DB`) | Read-Only Foreign Tables | Outbox Events |
|---|---|---|---|
| `system-ops-backups` | `platform_backup_schedules`, `platform_backups`, `platform_backup_restore_runs` | `platform_gyms`, `users` | `SUPERADMIN.BACKUP_SCHEDULE.UPDATED`, `SUPERADMIN.BACKUP.TRIGGERED`, `SUPERADMIN.BACKUP.RESTORE_REQUESTED` |
| `system-ops-cache-management` | None (zero DDL) | `platform_gyms` | `SUPERADMIN.CACHE.GLOBAL_FLUSHED`, `SUPERADMIN.CACHE.TENANT_FLUSHED` |
| `system-ops-infrastructure` | None (zero DDL) | `events_outbox` (`FAILED` incidents only) | None |
| `system-ops-jobs` | None (zero DDL) | `events_outbox` (operational lifecycle; zero self-emission) | None |
| `system-ops-migrations` | `platform_tenant_migration_runs` | `platform_gyms` (`id`, `gym_name`, `access_status` only) | `SUPERADMIN.MIGRATION.TRIGGERED` |
| `system-ops-overview` | None (read-only, zero DDL) | `events_outbox`, `platform_backups`, `platform_tenant_migration_runs` | None |
