# `system-ops-migrations` — Backend Feature Map (22 Sections)

## 1. Purpose & Ownership
- Role: `superadmin` | Domain: `superadmin-system-ops` (`5/6`) | Submodule: `system-ops-migrations`.
- Tracks tenant database schema rollout history and queues confirmed rollout triggers across active gyms.

## 2. Database & DDL Ownership
- Authoritative owner of `MASTER_DB.platform_tenant_migration_runs` (`PlatformTenantMigrationRunEntity`).
- Reuses applied migration `1766478220000-SuperadminOpsMigrations-CreateMigrationRunsTable.ts` (zero new DDL; Rule 39A).
- Column comments synced on entity (`Rule 115`). Immutable ledger (`BaseImmutableEntity` — no `updated_at` / `deleted_at`).

## 3. Module Architecture & CQRS Layout
- `migrations-constants/`: enums & constants.
- `migrations-types/`: raw SQL rows & frozen wire contract types.
- `migrations-domain/`: status/filter projection, factual descriptions, error sanitizer.
- `migrations-dto/`: `SuperadminMigrationsListQueryDto`, `SuperadminTriggerMigrationDto`.
- `migrations-exceptions/`: 3-part domain error codes + `messageKey`.
- `migrations-mappers/`: JSON wire & escaped error-free RAG markdown mappers.
- `migrations-repositories/`: entity + parameterized read & transactional write repositories.
- `migrations-services/`: CQRS query service & idempotent rollout orchestrator.
- `migrations-controllers/`: query controller + command controller.
- `migrations-jobs/`: reserved Wave 2D tenant DDL execution worker folder (`.gitkeep` retained).

## 4. API Endpoints (2 Frozen Routes)
- `GET /api/v1/superadmin/system-ops/migrations` (`?page=&limit=&status=&format=rag`) -> `200` `MigrationLog[]` + top-level `meta` (`totalPages >= 1`)
- `POST /api/v1/superadmin/system-ops/migrations/trigger` (`@Idempotent()`, `{ targetVersion }`) -> `202` `{ id, version, status: 'PENDING' }`

## 5. Authentication & Authorization
- `@Roles(UserRole.SUPERADMIN)`, `@ApiBearerAuth('jwt')`, explicit `@CurrentUser()` `401` guard on both endpoints.

## 6. Idempotency & Duplicate Prevention
- `POST /trigger` enforces durable PG `idempotency_keys` (`PLATFORM_SCOPED`, `409` on payload mismatch, replay returns original `202`).
- Skips active gyms that already have a `PENDING` or `RUNNING` run for the requested `targetVersion`; throws `409 MIGRATIONS.ROLLOUT.ALREADY_QUEUED` if all active gyms are already in flight.

## 7. Honest Rollout Semantics (Rule 113)
- Inserts real `PENDING` rows (`finished_at = NULL`, `error_summary = NULL`) — NEVER fakes `SUCCEEDED`/`COMPLETED`.
- If `0` active non-deleted gyms exist, throws `409 MIGRATIONS.ROLLOUT.NO_ACTIVE_TENANTS` honestly.
- No rollback worker/enum exists (`?status=ROLLED_BACK` / `?status=ROLLBACK` return `[]` honestly).

## 8. Outbox & Audit Trail
- Emits `SUPERADMIN.MIGRATION.TRIGGERED` into `events_outbox` atomically inside `UnitOfWorkService`.
- Appends immutable PII-free `audit_logs` (`entity_type = 'platform_tenant_migration_runs'`, `ip_address` captured).

## 9. Validation & Input Safety
- `PaginationQueryDto` base class (`limit <= 100`), `IsEnum` status filter.
- `targetVersion` validated with exact FE regex `/^v?\d+(?:\.\d+){1,2}$/` (`<= 32` chars).

## 10. Status Projection Mapping
- `PENDING` -> `PENDING`
- `RUNNING` -> `IN_PROGRESS`
- `SUCCEEDED` -> `COMPLETED`
- `FAILED` -> `FAILED`

## 11. Security & Error Redaction
- `LEFT JOIN platform_gyms` reads `gym_name` ONLY (zero owner name/email/phone/Aadhaar).
- `sanitizeMigrationErrorSummary()` keeps first line capped at `200` chars (zero raw stack traces or credentials).

## 12. Pagination Envelope Parity
- Returns `{ data, meta, message }` so `ResponseInterceptor` emits top-level `data: MigrationLog[]` + `meta` matching FE `SuperadminMigrationsListDataSchema`.

## 13. RAG Projections (Rule 117)
- `@RagResponse` on `GET /` emits escaped Markdown table omitting `errorLog`.

## 14. Internationalization (Rule 107)
- Split `migrations-locales/{en,hi}/superadmin-migrations-{errors,messages}.json` registered via `locales:merge`.
- Exceptions emit `messageKey` (`errors.system_ops_migrations.*`).

## 15. Core Slot Budget
- `6/7` slots (`MasterDataSourceProvider`, `UnitOfWorkService`, `IdempotencyService`, `TenantContextService`, `EventsOutboxEntity`, `AuditLogEntity`).

## 16. Module Isolation
- Strictly zero `exports:` on `SystemOpsMigrationsModule` and `SuperadminSystemOpsModule`.
- Zero sibling imports, exports, or cross-module HTTP calls.

## 17. Rate Limiting & SLA Registry
- `AUTHENTICATED_READ` on `GET /`; `AUTHENTICATED_WRITE` on `POST /trigger`.
- Both endpoints registered in `backend/src/core/config/endpoint-sla.registry.ts`.

## 18. Event Registry
- `SUPERADMIN.MIGRATION.TRIGGERED` registered in `backend/src/core/event-registry.constants.ts`.

## 19. Testing & Verification
- Offline Jest unit & contract suites (`migrations-tests/unit/`) + 8-state fixture catalog (`migrations-tests/fixtures/`).
- Idempotent PG seeder (`migrations-tests/harness/migrations.seed.ts`) verified on disposable PG 19 (`smart_gym_master_disposable_verify`).

## 20. Deferred Wave 2D Dependencies
- Automated multi-tenant DDL runner worker (`migrations-jobs/.gitkeep`) consuming `SUPERADMIN.MIGRATION.TRIGGERED` is deferred to Wave 2D.
- Global `ValidationExceptionFilter` `nestjs-i18n` lookup, live Redis, HTTP servers, browser E2E/axe/CWV, and Python E2E deferred.

## 21. Known FE Alignment Notes
- FE `SuperadminSystemOpsMigrationsMain.tsx` already masks `errorLog` behind `ui.migration_failed_safe_summary`; added `shrink-0` on `AlertTriangle` for narrow 320px viewports.

## 22. Rollback Safety
- Zero new DDL added; rollback removes `SystemOpsMigrationsModule` mount, SLA/event entries, and added files while keeping applied `1766478220000` intact.
- **Unit 33 Audit (`2026-12-28`):** Verified clean production BE (`{ data, meta, message }` shape, `202 Accepted` on `POST /trigger`, durable PG idempotency, `SUPERADMIN.MIGRATION.TRIGGERED` outbox event, zero `exports:`, zero raw `throw new Error`, `6/7` core slots, EN/HI `3/3` errors & `2/2` messages); added `ResponseInterceptor` JSON (top-level `meta`, no `statusCode`) + error-free `?format=rag` contract test to `superadmin-migrations.contract.spec.ts`.
