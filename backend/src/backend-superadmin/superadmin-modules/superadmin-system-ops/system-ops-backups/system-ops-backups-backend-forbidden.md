# `system-ops-backups` — Forbidden Rules

1. **NO fake backup completion (`Rule 113`):** `POST /trigger` and `POST /:id/restore` MUST insert `PENDING` rows and emit outbox events; never fabricate `COMPLETED`/`PASSED` states without a verified worker.
2. **NO fake download URLs (`Rule 32`, `Rule 122`):** Never return `/mock-backups/...` or unsigned bucket paths; issue pre-signed S3 URLs ONLY when `status === 'COMPLETED' && storage_ready === true`, else throw `404`.
3. **NO S3 token leaks in RAG/audit/logs (`Rule 52`, `Rule 117`):** `mapBackupDownloadToRag` and `audit_logs` MUST redact pre-signed URL query signatures.
4. **NO destructive direct DB overwrite (`Rule 16`, `Rule 113`):** Restore requests queue `platform_backup_restore_runs` rows only; live database restore requires the approved Wave 2D worker and operator confirmation.
5. **NO sibling imports, sibling writes, or module `exports:` (`Rule 0A.2`, `Rule 38`):** `SystemOpsBackupsModule` and `SuperadminSystemOpsModule` MUST declare zero `exports:`; `platform_gyms` and `users` are strictly read-only.
6. **NO unescaped LIKE patterns or unparameterized SQL (`Rule 17`):** All search filters MUST escape `\`, `%`, and `_` with `ESCAPE '\\'`.
7. **NO mutating applied migrations (`Rule 24`, `Rule 60`):** Never modify `1766478160000-SuperadminBackups-CreateBackupTables.ts`.
