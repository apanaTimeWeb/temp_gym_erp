# `system-ops-migrations` — Forbidden Actions & Guardrails

- **NO** `exports:` on `SystemOpsMigrationsModule` or `SuperadminSystemOpsModule`.
- **NO** rewriting applied migration `1766478220000-SuperadminOpsMigrations-CreateMigrationRunsTable.ts` (Rule 39A).
- **NO** sibling module imports, HTTP calls, or direct writes to `platform_gyms`.
- **NO** faking `SUCCEEDED`/`COMPLETED` status when queueing a rollout without a live DDL execution worker (Rule 113).
- **NO** silently succeeding when `0` active tenant gyms exist (`409 MIGRATIONS.ROLLOUT.NO_ACTIVE_TENANTS`).
- **NO** leaking raw multi-line stack traces or owner PII in wire JSON, RAG markdown, or `audit_logs`.
- **NO** bare `UPDATE ... RETURNING` calls through TypeORM `manager.query()` (use CTEs or repository inserts).
- **NO** writing to `updated_at` or `deleted_at` (`platform_tenant_migration_runs` is `BaseImmutableEntity`).
- **NO** destructive operations against `smart_gym_master` or `smart_gym_tenant_demo`.
