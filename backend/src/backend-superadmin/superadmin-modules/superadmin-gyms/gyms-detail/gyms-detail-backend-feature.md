---
role: superadmin
domain: superadmin-gyms
submodule: gyms-detail
database: MASTER_DB
status: IMPLEMENTED_WAVE_2A
version: 1.0.0
---

# gyms-detail — Autonomous Sub-Module Specification

## 1. Scope and Non-Scope
Serves `GET /api/v1/superadmin/gym-detail/business-overview?gymId=<uuid>` matching `SuperadminGymDetailDataSchema`. Non-scope: mutating gym records (`gyms-directory`), SaaS billing/tickets/usage (Wave 2B/2C).

## 2. Sub-Module Directory & Component Inventory
`detail-{constants,types,exceptions,dto,domain,repositories,mappers,services,controllers,locales,tests}/`, `contracts/`, `gyms-detail.module.ts`.

## 3. Controller & Endpoint Inventory
- `SuperadminGymsDetailQueryController`: `GET /api/v1/superadmin/gym-detail/business-overview`.

## 4. Frozen API Contract
### Request Shapes
Query param `gymId` (UUIDv4 required).
### Response Shapes
Matches `SuperadminGymDetailDataSchema` (no `statusCode` on 2xx).

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Returns all 7 canonical tabs, gym profile, lifecycle `activity`, and honest zeroed defaults for `usage`/`billing`/`support` blocks pending Wave 2B/2C tables.

## 6. Query & Mutation Flow / Key Sequences
`HTTP GET` -> `RolesGuard(SUPERADMIN)` -> `ReadRepo.fetchGymOverviewRows` -> `Mapper.toPayload` -> `ApiSuccess` or `?format=rag`.

## 7. Permissions, RBAC & Tenant Isolation Rules
Strictly `@Roles(UserRole.SUPERADMIN)`.

## 8. Data and State Architecture
Owns zero DDL (`Rule 39A`). Reads `platform_gyms` and `platform_gym_lifecycle_events` via parameterized SQL.

## 9. Repository Layer & Query Methods
`fetchGymOverviewRows(gymId)`.

## 10. Caching Strategy & Redis Key Registry
None.

## 11. Event Emitter & Consumer Registry
None (read-only).

## 12. Background Jobs & Distributed Queue Tasks
None.

## 13. Concurrency, Locks & Idempotency Rules
Naturally idempotent GET read.

## 14. Error & Exception Registry
- `400 VALIDATION.DTO.FAILED`
- `404 SUPERADMIN.GYM_DETAIL.NOT_FOUND`

## 15. Security, PII & Audit Logging Requirements
Never reads `aadhaar_encrypted`. RAG mapper omits email, phone, GST, and address (`Rule 117`).

## 16. Approved External & Infrastructure Dependencies
`ApiResponse`, `TenantContext`, `RateLimitGuard`, `RolesGuard` (`4 / 7`).

## 17. File Responsibility Map & Architecture Exceptions
All TS files carry `// RESPONSIBILITY:` + `// FLOW:` headers and obey `Rule 75` ceilings.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
Wave 2B/2C joins (`platform_saas_subscriptions`, `platform_usage_meters`, `platform_support_tickets`) intentionally left zeroed instead of fabricated.

## 19. Rule Compliance Checklist (35+ Verification Items)
WET isolation, zero duplicate DDL, `@/` imports, `en`/`hi` locales, 8-state mocks, RAG redaction.

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
`npm test -- superadmin-gyms-detail-orchestrator --runInBand`.

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
Imported via `SuperadminGymsModule`; registered in `ENDPOINT_SLA_REGISTRY`.

## 22. Deliverables & Version History
### Sub-Module Self-Audit & ZIP Compliance Gate (10/10 Required for Release)
All artifacts present; live DB execution: `DEFERRED_TO_HOST_RUNTIME`.
### Version Changelog
- `1.0.0` (2026-12-23): Wave 2A complete.
