---
role: superadmin
domain: superadmin-system-ops
submodule: system-ops-cache-management
database: MASTER_DB
status: IMPLEMENTED_WAVE_2C_REDIS_RUNTIME_DEFERRED
version: 1.0.0
---

# `system-ops-cache-management` — Backend Feature Specification

## 1. Scope & Non-Scope
Owns live Redis cache telemetry, active tenant selector list, and safe `SCAN`+`UNLINK` cache invalidation routes (`/redis`, `/tenants`, `/redis/flush-global`, `/redis/flush-tenant`). Node/uptime/API-health routes stay reserved for Unit 29 (`system-ops-infrastructure`).

## 2. Database Ownership & Schema
Zero new DDL or owned business tables. Reads `MASTER_DB.platform_gyms.{id,gym_name}` strictly read-only without owner PII. Writes audit/outbox entries to core `events_outbox` and `audit_logs`.

## 3. Domain Model & Enum Mapping
Uses frozen `CacheConnectionStatus` (`CONNECTED | DISCONNECTED | STALE`). Pure `INFO` parser derives `memoryUsagePercent`, `hitRatioPercent`, `totalKeysCached`, and `uptimeHours` strictly from live Redis responses.

## 4. API Endpoint Inventory
`GET /api/v1/superadmin/system-ops/infrastructure/redis`, `GET /tenants`, `POST /redis/flush-global`, `POST /redis/flush-tenant`.

## 5. Request Validation & DTOs
`SuperadminCacheFlushTenantDto` validates `tenantIds` as a non-empty UUID array (`1..100`). Unknown fields are rejected by the global `ValidationPipe`.

## 6. Response Envelopes & Pagination
Standard `ApiResponse<T>`. Telemetry returns `{ status, memoryUsagePercent, hitRatioPercent, totalKeysCached, uptimeHours }`; flushes return `200 OK` with `data: null`.

## 7. Authentication & Authorization
`@Roles(UserRole.SUPERADMIN)`, `@ApiBearerAuth('jwt')`, explicit `@CurrentUser()` `401` guard on all `4` handlers.

## 8. Multi-Tenancy & Scoping
`PLATFORM_SCOPED`; tenant flush validates every UUID against active `platform_gyms` and targets `cache:*:{tenantId}:*` strictly.

## 9. Concurrency & Safe Invalidation (Rule 106)
Executes bounded `SCAN` (`COUNT 500`, max `200` iterations) + `UNLINK` strictly under `cache:`; **never** calls `FLUSHALL` or `FLUSHDB`.

## 10. Idempotency Contract (Rule 103)
Both `POST` routes require RFC-4122 UUIDv4 `Idempotency-Key` stored durably in `idempotency_keys` (`PLATFORM_SCOPED`). Replay sets `X-Cache: IDEMPOTENCY_HIT`; changed payload returns `409`.

## 11. Transactional Outbox & Events (Rule 50)
Records `SUPERADMIN.CACHE.GLOBAL_FLUSHED` and `SUPERADMIN.CACHE.TENANT_FLUSHED` inside `UnitOfWork` strictly after Redis `UNLINK` succeeds.

## 12. Audit Logging & Privacy Hygiene
PII-free `audit_logs` captures `ip_address`, `tenantCount`, and `keysRemoved`; zero Redis passwords, hostnames, or raw cache key values logged.

## 13. Offline Redis Truthfulness (Rule 113)
When `REDIS_ENABLED=false` or Redis is unreachable, `GET /redis` returns `status: 'DISCONNECTED'` with `0` metrics, and both flush commands throw honest `503 CACHE.REDIS.UNAVAILABLE` without writing fake audit/outbox rows.

## 14. Metric Provenance
`used_memory / maxmemory` (`0` if `maxmemory=0`), `keyspace_hits / (hits + misses)`, `DBSIZE`, and `uptime_in_seconds / 3600`.

## 15. RAG Projections (`?format=rag`, Rule 117)
Both `GET` routes attach local `@RagResponse(...)` markdown formatters escaping pipes/newlines and omitting credentials/PII.

## 16. Internationalization (Rule 107)
Split `cache-management-locales/{en,hi}/superadmin-cache-management-{errors,messages}.json` merged via `locales:merge`. Every exception includes `messageKey`.

## 17. Rate Limiting & SLA Tiers (Rule 59)
Reads use `AUTHENTICATED_READ`, writes use `AUTHENTICATED_WRITE`. All `4` endpoints registered in `endpoint-sla.registry.ts`.

## 18. Known Gaps & Deferrals
- Live Redis server (`6379`) is closed locally (`DEFERRED_TO_HOST_RUNTIME`).
- Global `ValidationExceptionFilter` does not yet resolve `body.messageKey` via `nestjs-i18n`.
- Pre-split FE `url_config.ts` shares `/superadmin/system-ops/infrastructure*` prefix; dedicated `/cache` route migration would require explicit FE+BE contract approval. Unused legacy `BASE`/`UPTIME_HISTORY`/`API_HEALTH` entries remain outside active `Main.tsx` and belong to Unit 29.

## 19. Security Controls
Zero `FLUSHALL`/`FLUSHDB`, UUID validation blocking wildcard injection, zero `exports:`, zero sibling imports, zero dummy Redis metrics.

## 20. Test Strategy & Harness
Co-located Jest unit/contract specs, 8-state mocks, standalone harness, and idempotent PG `platform_gyms` seed.

## 21. Migration & Rollback Plan
Zero DDL added or modified; rollback removes module registration and host registry entries cleanly.

## 22. Version History
- `1.0.0` (2026-12-23): Initial Wave 2C implementation, FE parity/locale fixes, unit/contract specs, and PG 19 tenant-lookup/audit/outbox verification.
- `1.0.1` (2026-12-28): Unit 30 re-audit added `ResponseInterceptor` JSON + secret-free `?format=rag` contract test.
