---
role: auth
domain: auth-session
submodule: session-status-refresh-and-restore
database: MASTER_DB
status: IMPLEMENTED_WAVE_1
version: 1.0.0
---

# session-status-refresh-and-restore — Autonomous Sub-Module Specification

## 1. Scope and Non-Scope
Owns `GET /api/v1/auth/me`, `POST /api/v1/auth/refresh` (with reuse breach containment), retired `410 Gone` `set-cookie`/`set_cookie` routes, and authoritative `MASTER_DB` session tables (`auth_device_sessions`, `auth_refresh_tokens`, `auth_push_devices`).

## 2. Sub-Module Directory & Component Inventory
`status-refresh-and-restore-{constants,types,exceptions,dto,domain,repositories,migrations,mappers,services,controllers,locales,tests}/`, `contracts/`, `session-status-refresh-and-restore.module.ts`.

## 3. Controller & Endpoint Inventory
- `AuthSessionQueryController`: `GET /api/v1/auth/me` (Bearer JWT, `AUTHENTICATED_READ`).
- `AuthSessionCommandController`: `POST /api/v1/auth/refresh` (`@Public()`, `@Idempotent()`, `PUBLIC_AUTH_REFRESH`), `POST /api/v1/auth/set-cookie` + `set_cookie` (`410 Gone`).

## 4. Frozen API Contract
### Request Shapes
`/auth/refresh`: `{ refreshToken?: string }` (priority: body -> `Authorization: Bearer <refreshToken>` -> HttpOnly `gymsmart_refresh_token` cookie; requires UUIDv4 `Idempotency-Key`).
### Response Shapes
`/auth/me`: `{ success: true, message, data: { id, name, email, role, tenantId? }, requestId }`.
`/auth/refresh`: `{ success: true, message, data: { accessToken, refreshToken }, requestId }`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
1:1 parity with `AuthBackendUserResponseSchema` and `AuthBackendRefreshResponseSchema` (no `statusCode` on 2xx).

## 6. Query & Mutation Flow / Key Sequences
`/auth/refresh` -> verify JWT signature -> SHA-256 hash lookup -> if `rotated_at` is set, revoke device session + deactivate push devices + emit `AUTH.REFRESH.REUSE_DETECTED` + `audit_logs` -> otherwise atomically rotate token pair.

## 7. Permissions, RBAC & Tenant Isolation Rules
`/auth/me` requires valid access JWT; `/auth/refresh` validates refresh JWT signature + DB session status.

## 8. Data and State Architecture
Owns `MASTER_DB.auth_device_sessions`, `MASTER_DB.auth_refresh_tokens`, `MASTER_DB.auth_push_devices` with explicit `PK_`/`FK_`/`UQ_`/`IDX_` names (`<= 63` bytes).

## 9. Repository Layer & Query Methods
- `AuthSessionReadRepository`: `findActiveUserProfile()`, `findRefreshTokenByHash()`.
- `AuthSessionWriteRepository`: `rotateRefreshToken()`, `insertReplayRefreshToken()` (atomic active-session guard), `revokeOnTokenReuse()`.

## 10. Caching Strategy & Redis Key Registry
None (refresh rotation always queries authoritative PostgreSQL state).

## 11. Event Emitter & Consumer Registry
Emits `AUTH.REFRESH.REUSE_DETECTED` on breach containment. Registers `AUTH.SESSION.REFRESHED`, `AUTH.SESSION.REVOKED`.

## 12. Background Jobs & Distributed Queue Tasks
Outbox relay via host `OutboxRelayService`.

## 13. Concurrency, Locks & Idempotency Rules
Requires UUIDv4 `Idempotency-Key` (`Rule 103`). Stores only `{ sessionId, userId }` in `idempotency_keys.response_body` and hashes `{ tokenHash }` only (zero raw tokens in PostgreSQL — `Rule 52`). Exact retries return `X-Cache: IDEMPOTENCY_HIT` without triggering reuse breach revocation; reuse with a new key revokes the entire device session immediately. Atomic `UnitOfWork` rotation ensures only one successor token is active per rotated token hash (`UQ_auth_ref_tok_token_hash`).

## 14. Error & Exception Registry
- `401 AUTH.REFRESH.MISSING_TOKEN` / `AUTH.REFRESH.REJECTED` / `AUTH.TOKEN.INVALID`
- `410 AUTH.SESSION.SET_COOKIE_RETIRED`

## 15. Security, PII & Audit Logging Requirements
Only SHA-256 refresh hashes stored; reused tokens trigger immediate full-session revocation + audit trail (`Rule 52`).

## 16. Approved External & Infrastructure Dependencies
`ApiResponse`, `AppConfigService`, `TenantContext`, `UnitOfWorkService`, `IdempotencyService`, `JwtService`, `RateLimitGuard` (`7 / 7`).

## 17. File Responsibility Map & Architecture Exceptions
Every TS file carries `// RESPONSIBILITY:` + `// FLOW:` headers and obeys `Rule 75` ceilings.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
ADR: Retired `set-cookie` aliases kept explicitly returning `410 Gone` for strict frontend contract parity.

## 19. Rule Compliance Checklist (35+ Verification Items)
WET isolation, `@/` imports, `HttpStatus.*`, `<= 63`-byte constraints, `en`/`hi` locales, 8-state mocks, reuse breach revocation verified via Jest.

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
`npm test -- auth-session-orchestrator --runInBand` using `status-refresh-and-restore-tests/harness/auth-session.harness.ts`.

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Register `AuthDeviceSessionEntity`, `AuthRefreshTokenEntity`, `AuthPushDeviceEntity` in `DatabaseConfig` + `scripts/run-migrations.ts`.
2. Register `AuthSessionCreateSessionTables1766477080000` in `MASTER_RUNTIME_MIGRATIONS`.
3. Import via `AuthSessionModule`.
4. Ensure `/me`, `/refresh`, `/set-cookie`, `/set_cookie` are registered in `ENDPOINT_SLA_REGISTRY`.

## 22. Deliverables & Version History
### Sub-Module Self-Audit & ZIP Compliance Gate (10/10 Required for Release)
All artifacts present; live DB/Redis execution: `DEFERRED_TO_HOST_RUNTIME`.
### Version Changelog
- `1.0.0` (2026-12-23): Wave 1 implementation complete.
