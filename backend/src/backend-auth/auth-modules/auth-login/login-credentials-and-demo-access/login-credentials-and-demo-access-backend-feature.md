---
role: auth
domain: auth-login
submodule: login-credentials-and-demo-access
database: MASTER_DB
status: IMPLEMENTED_WAVE_1
version: 1.0.0
---

# login-credentials-and-demo-access — Autonomous Sub-Module Specification

## 1. Scope and Non-Scope
Owns credential login (`POST /api/v1/auth/login`), scrypt verification, Redis brute-force lockout, compact JWT issuance, and authoritative `MASTER_DB` identity tables (`users`, `auth_user_tenant_memberships`). Non-scope: refresh rotation (`auth-session`), logout (`auth-logout`), demo-login (`Rule 0G-B`).

## 2. Sub-Module Directory & Component Inventory
`credentials-and-demo-access-{constants,types,exceptions,dto,domain,repositories,migrations,mappers,services,controllers,locales,tests}/`, `contracts/`, `login-credentials-and-demo-access.module.ts`.

## 3. Controller & Endpoint Inventory
- `AuthLoginCommandController`: `POST /api/v1/auth/login` (`@Public()`, `@Idempotent()`, `@RateLimitTier(PUBLIC_AUTH)`).

## 4. Frozen API Contract
### Request Shapes
`{ email: string, password: string (min 6 chars) }`.
### Response Shapes
`200 OK`: `{ success: true, message, data: { accessToken, refreshToken, user: { id, name, email, role, tenantId? } }, requestId }`. No `statusCode` on 2xx.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
1:1 match with `AuthLoginCredentialsSchema`, `AuthBackendLoginResponseSchema`, and `AuthSessionConstants.PASSWORD_MIN_LENGTH = 6`.

## 6. Query & Mutation Flow / Key Sequences
`POST /auth/login` -> `LockoutService.isLocked()` -> `ReadRepo.findCredentialsByEmail()` -> `CryptoService.verifyPassword()` -> lockout increment (`401`) or active check (`403`) -> `reset()` -> sign compact access + refresh JWT -> `UnitOfWork` inserts `auth_device_sessions` + SHA-256 `auth_refresh_tokens` + `events_outbox` + `audit_logs`.

## 7. Permissions, RBAC & Tenant Isolation Rules
`@Public()` credential entry; resolves primary active workspace membership into compact JWT claims (`sub`, `role`, `gymId`, `branchId`, `deviceSessionId`, `permVersion`).

## 8. Data and State Architecture
Owns `MASTER_DB.users` (partial unique `UQ_users_email_active WHERE deleted_at IS NULL`) and `MASTER_DB.auth_user_tenant_memberships` (`auth_user_role_enum`). Forward FK to `platform_gyms` deferred to Wave 2.

## 9. Repository Layer & Query Methods
- `AuthLoginReadRepository`: `findCredentialsByEmail()`, `isSessionActive()`.
- `AuthLoginWriteRepository`: `createSessionWithRefreshToken()`, `insertRefreshTokenForSession()` (atomic active-session guard), `recordSessionCreated()`, `recordAccountLocked()` (UUID-safe `aggregateId` for unknown emails).

## 10. Caching Strategy & Redis Key Registry
Lockout counter key: `auth:lockout:<sha256(normalizedEmail)>` with TTL `AUTH_LOCKOUT_DURATION_SECONDS`.

## 11. Event Emitter & Consumer Registry
Emits `AUTH.SESSION.CREATED` and `AUTH.ACCOUNT.LOCKED` (on exact lockout threshold crossing) via `events_outbox`.

## 12. Background Jobs & Distributed Queue Tasks
Outbox relay via host `OutboxRelayService`.

## 13. Concurrency, Locks & Idempotency Rules
Requires UUIDv4 `Idempotency-Key` (`Rule 103`). Hashes `{ email, credentialDigest }` only; `idempotency_keys.response_body` stores `{ sessionId, user }` only (zero raw tokens in PostgreSQL — `Rule 52`). Replays re-verify active session + credentials and emit `X-Cache: IDEMPOTENCY_HIT`. Atomic PostgreSQL transaction inserts session + refresh token hash + outbox + audit together (`Rule 8A.1`).

## 14. Error & Exception Registry
- `401 AUTH.LOGIN.BACKEND_REJECTED`
- `403 AUTH.LOGIN.ACCOUNT_INACTIVE`
- `429 AUTH.ACCOUNT.LOCKED` / `SYSTEM.RATE_LIMIT.EXCEEDED`

## 15. Security, PII & Audit Logging Requirements
Node `crypto.scrypt` + 16-byte salt + `timingSafeEqual`; SHA-256 refresh hash only; redacted `audit_logs`; zero raw email inside Redis lockout keys.

## 16. Approved External & Infrastructure Dependencies
`ApiResponse`, `AppConfigService`, `TenantContext`, `UnitOfWorkService`, `RedisClientService/IdempotencyService`, `JwtService`, `RateLimitGuard` (`7 / 7` budget).

## 17. File Responsibility Map & Architecture Exceptions
All TS files carry `// RESPONSIBILITY:` + `// FLOW:` headers and obey `Rule 75` ceilings.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
ADR: `crypto.scrypt` avoids native addon deps (`bcrypt`/`argon2`). Forward FK to `platform_gyms` lands in Wave 2. Note: `AuthLoginLockoutService` currently fails open when Redis is unreachable (documented in Security Impact Analysis).

## 19. Rule Compliance Checklist (35+ Verification Items)
WET isolation, `@/` imports, `HttpStatus.*`, `<= 63`-byte constraints, `en`/`hi` locales, 8-state mocks, zero plaintext secrets.

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
`npm test -- auth-login-orchestrator --runInBand` using `credentials-and-demo-access-tests/harness/auth-login.harness.ts`.

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Register `AuthUserEntity` & `AuthUserTenantMembershipEntity` in `DatabaseConfig` + `scripts/run-migrations.ts`.
2. Register `AuthLoginCreateUsersAndMemberships1766477020000` in `MASTER_RUNTIME_MIGRATIONS`.
3. Import `LoginCredentialsAndDemoAccessModule` via `AuthLoginModule`.
4. Ensure `/api/v1/auth/login` is in `ENDPOINT_SLA_REGISTRY`.

## 22. Deliverables & Version History
### Sub-Module Self-Audit & ZIP Compliance Gate (10/10 Required for Release)
All artifacts present; live DB/Redis execution: `DEFERRED_TO_HOST_RUNTIME`.
### Version Changelog
- `1.0.0` (2026-12-23): Wave 1 implementation complete.
