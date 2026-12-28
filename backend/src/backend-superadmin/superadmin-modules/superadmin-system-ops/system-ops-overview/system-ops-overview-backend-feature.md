# `system-ops-overview` — Backend Feature Map (22 Sections)

## 1. Purpose & Ownership
- Role: `superadmin` | Domain: `superadmin-system-ops` (`6/6 COMPLETE`) | Submodule: `system-ops-overview`.
- Read-only operational health aggregator powering the System Operations dashboard summary cards.

## 2. Database & DDL Ownership
- Zero owned tables and zero DDL migrations (Rule 39A).
- Approved same-DB read-only queries against `MASTER_DB`: `SELECT 1`, `events_outbox`, `platform_backups`, `platform_tenant_migration_runs`.

## 3. Module Architecture & CQRS Layout
- `overview-constants/`: wire status enums & staleness threshold constant (`48h`).
- `overview-types/`: raw aggregate row & frozen wire contract types.
- `overview-domain/`: pure status resolution helpers.
- `overview-dto/`: `SuperadminOverviewSummaryQueryDto` (`?format=json|rag`).
- `overview-exceptions/`: `SYSTEM_OPS_OVERVIEW.AUTH.REQUIRED` + `messageKey`.
- `overview-mappers/`: ISO timestamp normalizer & escaped RAG markdown mapper.
- `overview-repositories/`: read-only parameterized SQL probe repository.
- `overview-services/`: read service combining live probes via `Promise.all`.
- `overview-controllers/`: read-only `GET /summary` controller.

## 4. API Endpoint (1 Frozen Route)
- `GET /api/v1/superadmin/system-ops/summary` (`?format=rag`) -> `{ infrastructureStatus, pendingJobs, lastBackupAt, backupStatus, migrationStatus }`.

## 5. Authentication & Authorization
- `@Roles(UserRole.SUPERADMIN)`, `@ApiBearerAuth('jwt')`, explicit `@CurrentUser()` `401` guard.

## 6. Infrastructure Status Semantics (Rule 113)
- `DOWN` if live `SELECT 1` fails.
- `DEGRADED` if Redis is disabled (`REDIS_ENABLED=false`) or unhealthy.
- `HEALTHY` only when both PG and enabled Redis pass health checks.

## 7. Backup Status Semantics
- `FAILED` if any non-deleted `FAILED` backup occurred in the last 24h.
- `DEGRADED` if zero completed backups exist (`lastBackupAt: null`) or latest completion is older than `48h`.
- `HEALTHY` otherwise.

## 8. Migration Status Semantics
- Inspects latest run per gym via `DISTINCT ON ("gym_id") ... ORDER BY "gym_id", "created_at" DESC, "id" DESC` so recovered gyms do not stay stuck `FAILED`.
- `FAILED` if any gym's latest run failed; `PENDING` if any is `PENDING`/`RUNNING`; else `UP_TO_DATE`.

## 9. Pending Jobs Count
- Real `COUNT(*)::int` of `events_outbox` rows where `status = 'PENDING'`.

## 10. Zero Writes & Zero Events
- Strictly read-only; zero mutations, zero idempotency table writes, zero outbox events.

## 11. Security & Privacy
- Zero tenant/owner PII, zero `last_error` / `error_summary` text exposed on wire or RAG.

## 12. Validation & Input Safety
- `SuperadminOverviewSummaryQueryDto` restricts `format` to `'json' | 'rag'`.

## 13. RAG Projections (Rule 117)
- `@RagResponse(mapOverviewSummaryToRag)` emits escaped Markdown bullets.

## 14. Internationalization (Rule 107)
- Split `overview-locales/{en,hi}/superadmin-overview-{errors,messages}.json` registered via `locales:merge`.

## 15. Core Slot Budget
- `3/7` slots (`MasterDataSourceProvider`, `RedisClientService`, `TenantContextService`).

## 16. Module Isolation
- Strictly zero `exports:` on `SystemOpsOverviewModule` and `SuperadminSystemOpsModule`.
- Zero sibling module imports or HTTP proxy calls.

## 17. Rate Limiting & SLA Registry
- `AUTHENTICATED_READ` tier registered in `backend/src/core/config/endpoint-sla.registry.ts`.

## 18. Testing & Verification
- Offline Jest unit & contract suites (`overview-tests/unit/`) + 8-state fixture catalog (`overview-tests/fixtures/`).
- Idempotent PG seeder (`overview-tests/harness/overview.seed.ts`) verified on disposable PG 19 (`smart_gym_master_disposable_verify`).

## 19. Domain Completion
- Completes **`superadmin-system-ops` `6/6`** (`backups`, `cache-management`, `infrastructure`, `jobs`, `migrations`, `overview`).

## 20. Deferred Host Dependencies
- Live Redis (`REDIS_ENABLED=false`, port `6379` closed locally) causes `infrastructureStatus: 'DEGRADED'` honestly.
- Global `ValidationExceptionFilter` `nestjs-i18n` lookup, live HTTP servers, browser E2E/axe/CWV, and Python E2E deferred.

## 21. Known FE Alignment Notes
- Fixed `module.name` in `locales/superadmin_system_ops_{en,hi}.json`, replaced `"Saving..."` → `"Saving…"` (`en.json`), and localized fallback message in `useSuperadminSystemOpsOverviewSummary.ts`.

## 22. Rollback Safety
- Zero DDL migrations; rollback removes `SystemOpsOverviewModule` mount, SLA entry, and this folder only.
- **Unit 34 Audit (`2026-12-28`):** Verified clean production BE (`GET /api/v1/superadmin/system-ops/summary`, zero `exports:`, zero DDL, zero raw `throw new Error`, `3/7` core slots, EN/HI `1/1` errors & messages); added `ResponseInterceptor` JSON (no `statusCode`) + PII/secret-free `?format=rag` contract test to `superadmin-overview.contract.spec.ts`. Completes **`superadmin-system-ops` `6/6`**.
