---
role: auth
domain: auth-logout
submodule: logout-session-termination
database: MASTER_DB
status: IMPLEMENTED_WAVE_1
version: 1.0.0
---

# logout-session-termination — Autonomous Sub-Module Specification

## 1. Scope and Non-Scope
Owns `POST /api/v1/auth/logout`, performing signature-verified session termination, refresh-token invalidation, push-device deactivation, transactional `AUTH.SESSION.REVOKED` outbox emission, and immutable `audit_logs` write.

## 2. Sub-Module Directory & Component Inventory
`session-termination-{constants,types,exceptions,dto,domain,repositories,mappers,services,controllers,locales,tests}/`, `contracts/`, `logout-session-termination.module.ts`.

## 3. Controller & Endpoint Inventory
- `AuthLogoutCommandController`: `POST /api/v1/auth/logout` (`@Public()`, `@Idempotent()`, `PUBLIC_AUTH_REFRESH`).

## 4. Frozen API Contract
### Request Shapes
Optional `{ refreshToken?: string }` (+ Bearer header and/or `gymsmart_refresh_token` cookie) + mandatory `Idempotency-Key` UUIDv4.
### Response Shapes
`200 OK`: `{ success: true, message: 'Logged out successfully.', data: null, requestId }`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
1:1 match with `AuthLogoutSessionTerminationBackendTransport` and `AuthBackendLogoutResponseSchema` (omits `statusCode` on 2xx).

## 6. Query & Mutation Flow / Key Sequences
`POST /auth/logout` -> verify access JWT signature (`ignoreExpiration: true`) OR refresh JWT signature -> `IdempotencyService.executeOnce` -> `UnitOfWork` revokes `auth_device_sessions`, marks `auth_refresh_tokens`, deactivates `auth_push_devices`, writes `events_outbox` + `audit_logs`.

## 7. Permissions, RBAC & Tenant Isolation Rules
Bearer-tolerant (`@Public()`) so expired access tokens can cleanly revoke server sessions ONLY after cryptographic signature verification. Forged tokens are ignored (zero revocation).

## 8. Data and State Architecture
Owns zero DDL (`Rule 39A`); updates `auth-session`-owned tables via parameterized SQL.

## 9. Repository Layer & Query Methods
- `AuthLogoutWriteRepository.revokeSession(manager, input)`.

## 10. Caching Strategy & Redis Key Registry
Lock key: `lock:idempotency:{actorId}:{tenantScope}:POST /api/v1/auth/logout:{uuid}`.

## 11. Event Emitter & Consumer Registry
Emits `AUTH.SESSION.REVOKED` via `events_outbox`. Consumes: none.

## 12. Background Jobs & Distributed Queue Tasks
Outbox relay via host `OutboxRelayService`.

## 13. Concurrency, Locks & Idempotency Rules
Mandatory UUIDv4 `Idempotency-Key`; replay emits `X-Cache: IDEMPOTENCY_HIT`; `COALESCE("revoked_at", $1)` keeps DB update naturally idempotent.

## 14. Error & Exception Registry
- `400 IDEMPOTENCY.KEY.REQUIRED` / `IDEMPOTENCY.KEY.INVALID`
- `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`
- `429 SYSTEM.RATE_LIMIT.EXCEEDED`

## 15. Security, PII & Audit Logging Requirements
Signature verification mandatory before any mutation; RAG projection emits zero tokens/emails/IPs (`Rule 117`); `audit_logs` records redacted metadata.

## 16. Approved External & Infrastructure Dependencies
`ApiResponse`, `AppConfigService`, `TenantContext`, `UnitOfWorkService`, `IdempotencyService`, `JwtService`, `RateLimitGuard` (`7 / 7`).

## 17. File Responsibility Map & Architecture Exceptions
Every TS file carries `// RESPONSIBILITY:` + `// FLOW:` headers and obeys `Rule 75` ceilings.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
ADR: `ignoreExpiration: true` strictly limited to logout revocation of genuine signed access tokens so expired sessions cannot linger active in DB.

## 19. Rule Compliance Checklist (35+ Verification Items)
WET isolation, zero duplicate DDL, `@/` imports, `HttpStatus.*`, `en`/`hi` locales, 8-state mocks, RAG PII redaction.

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
`npm test -- auth-logout-orchestrator --runInBand`.

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
Imported via `AuthLogoutModule`; registered in `ENDPOINT_SLA_REGISTRY`.

## 22. Deliverables & Version History
### Sub-Module Self-Audit & ZIP Compliance Gate (10/10 Required for Release)
All artifacts present; live DB/Redis execution: `DEFERRED_TO_HOST_RUNTIME`.
### Version Changelog
- `1.0.0` (2026-12-23): Wave 1 implementation complete.
