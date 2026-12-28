---
role: superadmin
domain: superadmin-system-ops
submodule: system-ops-infrastructure
database: MASTER_DB
status: IMPLEMENTED_WAVE_2C_TSDB_DEFERRED
version: 1.0.1
---

# `system-ops-infrastructure` — Backend Feature Specification

## 1. Scope & Non-Scope
Read-only runtime monitoring endpoints: `GET /api/v1/superadmin/system-ops/infrastructure` (live OS + DB + Redis probes), `/uptime-history` (truthful `[]` until TSDB snapshots store approved), and `/api-health` (real `prom-client` snapshot + recent `FAILED` `events_outbox` incidents). Redis cache telemetry & flush routes belong strictly to Unit 28 (`system-ops-cache-management`).

## 2. Database Ownership & Schema
Zero DDL and zero owned tables. Executes lightweight `SELECT 1` and read-only `events_outbox` (`FAILED` status, last 24h, omits `last_error`).

## 3. Domain Model & Enum Mapping
Uses `InfrastructureNodeStatus` (`HEALTHY | DEGRADED | DOWN`) and `InfrastructureNodeFilter` (`ALL | HEALTHY | DEGRADED | DOWN`).

## 4. API Endpoint Inventory
`GET /api/v1/superadmin/system-ops/infrastructure`, `GET /uptime-history`, `GET /api-health`.

## 5. Request Validation & DTOs
`SuperadminInfrastructureNodesQueryDto` validates optional `statusFilter` enum.

## 6. Response Envelopes & Pagination
Standard `ApiResponse<T>` envelopes matching frozen FE Zod schemas (`InfrastructureNodeSchema[]`, `UptimePoint[]`, `V1Data`).

## 7. Authentication & Authorization
`@Roles(UserRole.SUPERADMIN)`, `@ApiBearerAuth('jwt')`, explicit `@CurrentUser()` `401` guard on all `3` handlers.

## 8. Multi-Tenancy & Scoping
Platform-level `SUPERADMIN` read-only observability endpoints (`PLATFORM_SCOPED`).

## 9. Concurrency & Locking
Read-only probes executed concurrently via `Promise.all`; zero write locks.

## 10. Idempotency Contract (Rule 103)
`NOT_APPLICABLE` — read-only `GET` endpoints never require `Idempotency-Key`.

## 11. Transactional Outbox & Events (Rule 50)
Zero emitted events. Reads `FAILED` outbox rows strictly read-only without exposing `last_error` payloads.

## 12. Audit Logging & Privacy Hygiene
Read-only endpoints omit internal IP addresses, DB credentials, Redis URLs, and raw exception stacks.

## 13. Real-Probe Truthfulness (Rule 113)
`app-primary` reports real Node `os` memory % (`cpuPercent: null` on Windows where `loadavg` is zero, `diskPercent: null` honestly), `master-db` reports live `SELECT 1`, `redis-cache` reports `RedisClientService.checkHealth()` (`DEGRADED` when non-prod noop), and `/uptime-history` returns `[]` honestly until a TSDB store is connected.

## 14. Metric Provenance
`MetricsService.getMetricsSnapshot()` supplies `gym_erp_http_requests_total` and `gym_erp_http_request_duration_seconds_bucket`; `events_outbox` supplies `FAILED` incident entries.

## 15. RAG Projections (`?format=rag`, Rule 117)
All `3` `GET` routes attach local `@RagResponse(...)` escaped markdown formatters.

## 16. Internationalization (Rule 107)
Split `infrastructure-locales/{en,hi}/superadmin-infrastructure-{errors,messages}.json` merged via `locales:merge`.

## 17. Rate Limiting & SLA Tiers (Rule 59)
All `3` routes use `AUTHENTICATED_READ` and are registered in `endpoint-sla.registry.ts`.

## 18. Known Gaps & Deferrals
- Historical uptime time-series storage (Prometheus/TSDB or snapshot table) is not yet approved (`GET /uptime-history` returns `[]` honestly).
- Live Redis (`6379`) is closed locally (`redis-cache` reports `DEGRADED`).
- Global `ValidationExceptionFilter` does not yet resolve `body.messageKey` via `nestjs-i18n`.
- Pre-split FE `system_ops_infrastructure` retains unused Redis/FlushTenantModal components overlapping with Unit 28 (preserved per Rule 01 Zero Feature Eviction).

## 19. Security Controls
Zero `last_error` leaks, zero internal host credentials, zero `exports:`, zero sibling imports, zero dummy telemetry.

## 20. Test Strategy & Harness
Co-located Jest unit/contract specs, 8-state mocks, standalone harness, and idempotent PG `events_outbox` incident seed.

## 21. Migration & Rollback Plan
Zero DDL; rollback removes module registration and host registry entries cleanly.

## 22. Version History
- `1.0.0` (2026-12-23): Initial Wave 2C implementation, FE CSS token / locale / Refresh fixes, unit/contract specs, and PG 19 verification.
- `1.0.1` (2026-12-28): Unit 31 full-stack audit — verified clean production BE (`ResponseInterceptor`-compatible array/object payloads, zero raw `throw new Error`, zero `exports:`, zero DDL, `4/7` core slots, EN/HI parity), added `ResponseInterceptor` JSON (no `statusCode`) + secret-free `?format=rag` contract tests across all 3 endpoints, and aligned FE `url_config.ts` / MSW / `superadminMockHandlers.ts` to `/api/v1`.
