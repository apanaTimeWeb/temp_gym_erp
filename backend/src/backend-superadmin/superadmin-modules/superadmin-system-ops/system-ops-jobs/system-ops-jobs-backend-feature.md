# `system-ops-jobs` — Backend Feature Map (22 Sections)

## 1. Purpose & Ownership
- Role: `superadmin` | Domain: `superadmin-system-ops` (`4/6`) | Submodule: `system-ops-jobs`.
- Manages operational lifecycle of background domain events stored in `MASTER_DB.events_outbox`.

## 2. Database & DDL Ownership
- Authoritative DDL owner: `src/core/database/migrations/` (Rule 39A). Zero DDL added by this submodule.
- Backing table: `MASTER_DB.events_outbox` (`BaseImmutableEntity` — no `updated_at` or `deleted_at`).
- Cancel state represented without enum DDL via `status = 'FAILED'` + `last_error = 'CANCELLED_BY_SUPERADMIN'`.

## 3. Module Architecture & CQRS Layout
- `jobs-constants/`: enums & constants.
- `jobs-types/`: raw SQL rows & frozen wire contract types.
- `jobs-domain/`: pure status mapping, queue extraction, secret payload redaction, ID normalization.
- `jobs-dto/`: validated `SuperadminJobsListQueryDto` & `SuperadminJobsBulkIdsDto`.
- `jobs-exceptions/`: 3-part domain error codes + `messageKey`.
- `jobs-mappers/`: JSON wire & escaped payload-free RAG markdown mappers.
- `jobs-repositories/`: parameterized read & transactional write repositories.
- `jobs-services/`: CQRS query service, bulk orchestrator, & item orchestrator (`<= 300` lines each).
- `jobs-controllers/`: read controller, static bulk write controller, & item `:id` write controller (`<= 200` lines each; static routes registered before `:id`).
- `jobs-jobs/`: reserved Wave 2D BullMQ worker folder (`.gitkeep` retained).

## 4. API Endpoints (9 Frozen Routes)
- `GET /api/v1/superadmin/system-ops/jobs` (`?page=&limit=&status=&queue=&format=rag`)
- `GET /api/v1/superadmin/system-ops/jobs/queue-health` (`?format=rag`)
- `POST /api/v1/superadmin/system-ops/jobs/retry-all` (`@Idempotent()`)
- `POST /api/v1/superadmin/system-ops/jobs/clear-completed` (`@Idempotent()`)
- `POST /api/v1/superadmin/system-ops/jobs/bulk-retry` (`@Idempotent()`)
- `POST /api/v1/superadmin/system-ops/jobs/bulk-delete` (`@Idempotent()`)
- `POST /api/v1/superadmin/system-ops/jobs/:id/retry` (`@Idempotent()`)
- `POST /api/v1/superadmin/system-ops/jobs/:id/cancel` (`@Idempotent()`)
- `DELETE /api/v1/superadmin/system-ops/jobs/:id` (`@Idempotent()`)

## 5. Authentication & Authorization
- `@Roles(UserRole.SUPERADMIN)`, `@ApiBearerAuth('jwt')`, explicit `@CurrentUser()` `401` guard on all 9 endpoints.

## 6. Idempotency & Concurrency
- All 7 write endpoints enforce durable PG `idempotency_keys` (`PLATFORM_SCOPED`) via `IdempotencyService.executeOnce`.
- Single-row mutations lock target rows with `SELECT ... FOR UPDATE` inside `UnitOfWorkService`.

## 7. Audit Trail
- Immutable `audit_logs` entries written inside the same transaction (`entity_type = 'events_outbox'`, `ip_address` captured).
- Zero raw payloads, secrets, or stack traces written to `audit_logs`.

## 8. Outbox Recursion Protection
- Deliberately emits ZERO outbox events when mutating `events_outbox` to prevent infinite relay loops.

## 9. Validation & Input Safety
- `PaginationQueryDto` base class (`limit <= 100`), `IsEnum` status, lowercase trimmed queue (`<= 64` chars), UUID array (`1..100`).
- `ParseUUIDPipe` on all `:id` route parameters.

## 10. Status Mapping (Honest Semantics)
- `PENDING` -> `DELAYED`
- `PUBLISHED` -> `COMPLETED`
- `FAILED` + `CANCELLED_BY_SUPERADMIN` -> `CANCELLED`
- `FAILED` (other) -> `FAILED`
- `?status=ACTIVE` -> `[]` honestly (no in-flight `ACTIVE` state exists in `events_outbox`; `running: 0`).

## 11. State Transition Guards
- `retry-one`: `FAILED` (incl. cancelled) -> `PENDING` (`last_error = NULL`); `409` on `PENDING`/`PUBLISHED`.
- `retry-all`: retries non-cancelled `FAILED` only (never resurrects intentionally cancelled jobs).
- `bulk-retry`: retries explicitly selected `FAILED` (incl. cancelled) IDs.
- `cancel-one`: `PENDING` -> `FAILED` + sentinel; `409` on `PUBLISHED`/`FAILED`.
- `delete-one`: `PUBLISHED`/`FAILED` only; `409` on `PENDING` to protect live domain events.
- `bulk-delete`: deletes selected `PUBLISHED`/`FAILED` only (skips `PENDING`).
- `clear-completed`: deletes `PUBLISHED` history rows only.

## 12. Security & Secret Redaction
- `sanitizeJobPayload()` recursively redacts secret/password/token/hash/aadhaar/apikey/private/authorization/cookie/email/phone/credential keys (`depth <= 4`).
- `sanitizeFailureReason()` keeps first line capped at 200 chars; cancelled sentinel renders `'Cancelled by Superadmin.'`.

## 13. Pagination Envelope Parity
- Query service returns `{ data, meta, message }` so `ResponseInterceptor` emits top-level `data: BackgroundJob[]` + `meta` (`totalPages >= 1`) matching FE `SuperadminSystemOpsJobsListDataSchema`.

## 14. RAG Projections (Rule 117)
- `@RagResponse` on both GET routes emits escaped Markdown tables/bullets with zero payloads or stack traces.

## 15. Internationalization (Rule 107)
- Split `jobs-locales/{en,hi}/superadmin-jobs-{errors,messages}.json` registered via `locales:merge`.
- Exceptions emit `messageKey` (`errors.system_ops_jobs.*`).

## 16. Core Slot Budget
- `6/7` slots (`MasterDataSourceProvider`, `UnitOfWorkService`, `IdempotencyService`, `TenantContextService`, `EventsOutboxEntity`, `AuditLogEntity`).

## 17. Module Isolation
- Strictly zero `exports:` on `SystemOpsJobsModule` and `SuperadminSystemOpsModule`.
- Zero sibling imports, exports, or cross-module HTTP calls.

## 18. Rate Limiting & SLA Registry
- `AUTHENTICATED_READ` on both GET routes; `AUTHENTICATED_WRITE` on all 7 mutations.
- All 9 endpoints registered in `backend/src/core/config/endpoint-sla.registry.ts`.

## 19. Testing & Verification
- Offline Jest unit & contract suites (`jobs-tests/unit/`) + 8-state fixture catalog (`jobs-tests/fixtures/`).
- Idempotent PG seeder (`jobs-tests/harness/jobs.seed.ts`) verified on disposable PG 19 (`smart_gym_master_disposable_verify`).

## 20. Deferred Wave 2D Dependencies
- Live BullMQ worker execution / Redis relay (`REDIS_ENABLED=false`, port `6379` closed locally) deferred to host runtime.
- Live HTTP servers, global `ValidationExceptionFilter` `nestjs-i18n` translation, and Python E2E deferred.

## 21. Known FE Alignment Notes
- FE `locales/superadmin_system_ops_jobs_en.json` stale `"Module Purpose"` replaced with `"Background Jobs"` / `"Monitor async queues, inspect payloads, and manage tasks."`.

## 22. Rollback Safety
- Zero DDL migrations added; rollback removes `SystemOpsJobsModule` mount, SLA entries, and this folder only.
- **Unit 32 Audit (`2026-12-28`):** Verified clean production BE (`{ data, meta, message }` shape, zero `exports:`, static bulk controller registered before `:id`, zero raw `throw new Error`, `6/7` core slots, EN/HI `3/3` errors & `9/9` messages); added `ResponseInterceptor` JSON (top-level `meta`, no `statusCode`), controller ordering, and secret-free `?format=rag` assertions to `superadmin-jobs.contract.spec.ts`.
