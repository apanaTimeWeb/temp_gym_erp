---
role: auth
domain: auth-session
submodule: session-ghost-restoration
database: NONE
status: STUB_WAVE_2_PENDING
version: 1.0.0
---

# session-ghost-restoration — Autonomous Sub-Module Specification

## 1. Scope and Non-Scope
Provides documented Wave 1 stub endpoint `POST /api/v1/auth/exit-ghost-login` (+ alias `exit_ghost_login`) matching `frontend_auth` route names. Cookie swap currently happens inside Next.js BFF; DB-backed impersonation audit lands in Wave 2 (`backend-superadmin`).

## 2. Sub-Module Directory & Component Inventory
`ghost-restoration-{constants,types,exceptions,dto,domain,mappers,services,controllers,locales,tests}/`, `contracts/`, `session-ghost-restoration.module.ts`.

## 3. Controller & Endpoint Inventory
- `AuthGhostCommandController`: `POST /api/v1/auth/exit-ghost-login` and `exit_ghost_login` (JWT required, `@Idempotent()`, `AUTHENTICATED_WRITE`, `X-Stub-Response: true`).

## 4. Frozen API Contract
### Request Shapes
Optional `{ reason?: string }` + mandatory `Idempotency-Key` UUIDv4 header.
### Response Shapes
`200 OK` + header `X-Stub-Response: true`: `{ success: true, message, data: null, requestId }`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Mirrors `AuthSessionGhostRestorationExitGhostLoginRouteHandler` `Idempotency-Key` requirement and `data: null` envelope.

## 6. Query & Mutation Flow / Key Sequences
`HTTP POST` -> `JwtAuthGuard` -> `Idempotency-Key` UUIDv4 validation -> `X-Stub-Response: true` acknowledgement.

## 7. Permissions, RBAC & Tenant Isolation Rules
Requires valid Bearer JWT (`JwtAuthGuard`).

## 8. Data and State Architecture
Zero DB tables in Wave 1.

## 9. Repository Layer & Query Methods
None in Wave 1.

## 10. Caching Strategy & Redis Key Registry
None.

## 11. Event Emitter & Consumer Registry
Reserves `AUTH.GHOST_SESSION.RESTORED` for Wave 2.

## 12. Background Jobs & Distributed Queue Tasks
None.

## 13. Concurrency, Locks & Idempotency Rules
Enforces UUIDv4 `Idempotency-Key` (`400 IDEMPOTENCY.KEY.REQUIRED` / `INVALID`).

## 14. Error & Exception Registry
- `400 IDEMPOTENCY.KEY.REQUIRED` / `IDEMPOTENCY.KEY.INVALID`
- `401 AUTH.TOKEN.MISSING` / `AUTH.TOKEN.INVALID`

## 15. Security, PII & Audit Logging Requirements
Zero fake DB writes; explicitly labelled stub (`Rule 81`).

## 16. Approved External & Infrastructure Dependencies
`ApiResponse`, `TenantContext`, `RateLimitGuard` (`3 / 7`).

## 17. File Responsibility Map & Architecture Exceptions
All TS files carry `// RESPONSIBILITY:` + `// FLOW:` headers and obey `Rule 75` ceilings.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
ADR: Stubbed transparently with `X-Stub-Response: true` until Wave 2 `superadmin` impersonation table exists.

## 19. Rule Compliance Checklist (35+ Verification Items)
WET isolation, `@/` imports, `HttpStatus.*`, `Rule 81` stub header, `en`/`hi` locales, 8-state mocks.

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
`npm test -- auth-ghost-orchestrator --runInBand`.

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
Imported via `AuthSessionModule`; registered in `ENDPOINT_SLA_REGISTRY`.

## 22. Deliverables & Version History
### Sub-Module Self-Audit & ZIP Compliance Gate (10/10 Required for Release)
10/10 Wave 1 stub artifacts complete.
### Version Changelog
- `1.0.0` (2026-12-23): Wave 1 Rule 81 stub complete.
