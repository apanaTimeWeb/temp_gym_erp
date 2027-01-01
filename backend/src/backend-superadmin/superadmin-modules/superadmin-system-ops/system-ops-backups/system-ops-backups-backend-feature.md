---
role: superadmin
domain: superadmin-system-ops
submodule: system-ops-backups
database: MASTER_DB
status: IMPLEMENTED_WAVE_2C_WORKER_DEFERRED
version: 1.0.0
---

# `system-ops-backups` — Backend Feature Specification

## 1. Scope & Non-Scope
Owns `/api/v1/superadmin/system-ops/backups` (list, health, schedule read/update, trigger global snapshot, pre-signed S3 download, restore queue). Background `pg_dump` / `pg_restore` / cron execution workers remain deferred to Wave 2D.

## 2. Database Ownership & Schema
Owns `platform_backup_schedules`, `platform_backups`, and `platform_backup_restore_runs` in `MASTER_DB` (migrations `1766478160000` + additive `1766479060000`). Reads `platform_gyms.{gym_name,db_name}` read-only via `LEFT JOIN`.

## 3. Domain Model & Enum Mapping
Persistent `plat_backup_status_enum` (`PENDING`, `RUNNING`, `COMPLETED`, `FAILED`) maps to FE wire `IN_PROGRESS` / `SUCCESS` / `FAILED`. Restore runs use `plat_backup_restore_status_enum` (`PENDING`, `RUNNING`, `PASSED`, `FAILED`).

## 4. API Endpoint Inventory
`GET /`, `GET /health`, `GET /schedule`, `GET /:id/download`, `PATCH /schedule`, `POST /trigger`, `POST /:id/restore`.

## 5. Request Validation & DTOs
`SuperadminBackupsListQueryDto` extends `PaginationQueryDto` (`search` <= 120 chars, `status` enum). `SuperadminBackupsUpdateScheduleDto` validates 5-field numeric cron subset (domain helper) and `retentionDays` (`1..365`).

## 6. Response Envelopes & Pagination
Standard `ApiResponse<T>`. List endpoint returns `{ items, meta }` (`totalPages >= 1`, `hasNextPage`, `hasPrevPage`). Async commands `trigger` and `restore` return `202 Accepted` with `data: null`.

## 7. Authentication & Authorization
`@Roles(UserRole.SUPERADMIN)`, `@ApiBearerAuth('jwt')`, explicit `@CurrentUser()` `401` guard on all `7` handlers.

## 8. Multi-Tenancy & Scoping
`MASTER_DB` platform scope (`PLATFORM_SCOPED`); `gym_id IS NULL` denotes global `MASTER_DB` snapshots and schedule.

## 9. Concurrency & Locking
`FOR UPDATE` on active global schedule row + unique partial index `UQ_plat_bkp_sched_global_act`; `FOR UPDATE OF b` before validating restore eligibility (`404` missing, `409` non-`COMPLETED`).

## 10. Idempotency Contract (Rule 103)
All `3` write routes require RFC-4122 UUIDv4 `Idempotency-Key` (or `X-Idempotency-Key`) stored durably in `idempotency_keys` (`PLATFORM_SCOPED`). Replay sets `X-Cache: IDEMPOTENCY_HIT`; payload mismatch returns `409`.

## 11. Transactional Outbox & Events (Rule 50)
Single `UnitOfWork` commits row change + `events_outbox` + `audit_logs`: `SUPERADMIN.BACKUP_SCHEDULE.UPDATED`, `SUPERADMIN.BACKUP.TRIGGERED`, `SUPERADMIN.BACKUP.RESTORE_REQUESTED`.

## 12. Audit Logging & Privacy Hygiene
Writes PII-free `audit_logs` capturing `ip_address` from `getCurrentRequestContext()`. Never logs S3 pre-signed URLs or query signatures.

## 13. Private Storage & Signed Downloads (Rule 122)
`GET /:id/download` issues a short-lived S3 pre-signed URL ONLY when `status === 'COMPLETED'`, `storage_ready === true`, and `object_key` is non-pending; otherwise throws honest `404 BACKUPS.ARTIFACT.NOT_AVAILABLE`.

## 14. Backup Health Posture & Metric Provenance
`GET /health` queries live active `platform_gyms` via fan-out-free `LEFT JOIN LATERAL` over `platform_backups` (`<= 24h` COMPLETED = `HEALTHY`, `25–48h` or PENDING/RUNNING = `WARNING`, `> 48h`, `FAILED`, or missing = `FAILED`). `restoreHistory` reads real rows from `platform_backup_restore_runs`.

## 15. RAG Projections (`?format=rag`, Rule 117)
All `4` `GET` routes attach local `@RagResponse(...)` markdown formatters escaping pipes/newlines and redacting signed download query tokens.

## 16. Internationalization (Rule 107)
Co-located `backups-locales/{en,hi}/superadmin-backups-{errors,messages}.json` merged via `locales:merge`. Every exception includes `messageKey`.

## 17. Rate Limiting & SLA Tiers (Rule 59)
Reads use `AUTHENTICATED_READ`, writes use `AUTHENTICATED_WRITE`. All `7` endpoints registered in `endpoint-sla.registry.ts`.

## 18. Known Gaps & Wave 2D Deferrals
- Actual `pg_dump`, S3 upload (`storage_ready = true`), cron scheduler, and `pg_restore` execution workers live outside Wave 2C (`backups-jobs/` and `backups-adapters/` kept empty with `.gitkeep`).
- Global `ValidationExceptionFilter` does not yet resolve `body.messageKey` via `nestjs-i18n`.
- Live Redis (`6379`) closed locally (`DEFERRED_TO_HOST_RUNTIME`).
- Backup type filtering (`AUTOMATED` vs `MANUAL`) stays intentionally uncontracted until schema adds a type column.

## 19. Security Controls
Parameterized SQL everywhere, `ESCAPE '\\'` wildcard-safe `ILIKE`, zero `exports:`, zero sibling imports, zero dummy download URLs, `409` gate on non-completed restores.

## 20. Test Strategy & Harness
Co-located Jest unit/contract specs (`backups-tests/unit/`), 8-state mocks (`backups-tests/fixtures/`), standalone harness (`backups-tests/harness/backups.harness.ts`), and idempotent PG seeder (`backups-tests/harness/backups.seed.ts`).

## 21. Migration & Rollback Plan
Applied `1766478160000` remains untouched. Forward additive `1766479060000-SuperadminBackups-AddRestoreRunsAndArtifactMetadata.ts` is fully reversible via `down()`.

## 22. Version History
- `1.0.0` (2026-12-23): Initial Wave 2C implementation, additive migration `1766479060000`, unit/contract tests, and disposable PG 19 verification.
- `1.0.1` (2026-12-28): Unit 29 re-audit fixed `SuperadminBackupsQueryController.listBackups` returning `{ items, meta }` instead of `{ data: items, meta }` (matching `ResponseInterceptor` JSON + `?format=rag` unwrapping) and added contract test.
