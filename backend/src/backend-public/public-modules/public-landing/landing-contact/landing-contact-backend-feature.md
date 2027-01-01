---
role: public
domain: public-landing
submodule: landing-contact
database: MASTER_DB
status: IMPLEMENTED_WAVE_1
version: 1.0.0
---

# landing-contact — Autonomous Sub-Module Specification

## 1. Scope and Non-Scope
Owns unauthenticated public contact inquiry submission (`POST /api/v1/landing/contact`) and `MASTER_DB.public_contacts`. Non-scope: booking requests (`landing-booking`), outbound email delivery.

## 2. Sub-Module Directory & Component Inventory
`contact-constants/`, `contact-types/`, `contact-exceptions/`, `contact-dto/`, `contact-domain/`, `contact-repositories/`, `contact-migrations/`, `contact-mappers/`, `contact-services/`, `contact-controllers/`, `contact-locales/{en,hi}/`, `contact-tests/{unit,fixtures,harness}/`, `contracts/`, `landing-contact.module.ts`.

## 3. Controller & Endpoint Inventory
- `PublicLandingContactCommandController`: `POST /api/v1/landing/contact` (`@Public()`, `@Idempotent()`, `@RateLimitTier(PUBLIC_FORM)`).

## 4. Frozen API Contract
### Request Shapes
`{ name: string, email: string, message: string }`.
### Response Shapes
`201 Created`: `{ success: true, message: string, data: null, requestId: uuid }` (strictly omits `statusCode`).

## 5. UI-Required Fields Mapping (Rule 82A Parity)
1:1 match with `PublicLandingContactSchema` and `PublicLandingNullApiResponseSchema.strict()`.

## 6. Query & Mutation Flow / Key Sequences
`HTTP POST` -> `GlobalValidationPipe` -> `RateLimitTier(PUBLIC_FORM)` -> `IdempotencyService.executeOnce` -> `UnitOfWork.execute` -> sanitize -> insert `public_contacts` + `events_outbox` (`PUBLIC.CONTACT.SUBMITTED`).

## 7. Permissions, RBAC & Tenant Isolation Rules
Public intake (`@Public()`), `PLATFORM_SCOPED` (`MASTER_DB`).

## 8. Data and State Architecture
Table: `MASTER_DB.public_contacts` (`id`, `created_at`, `updated_at`, `deleted_at`, `name`, `email`, `message`, `status`). Enum: `public_contacts_status_enum`.

## 9. Repository Layer & Query Methods
- `PublicLandingContactWriteRepository`: `createContact()`, `enqueueSubmittedEvent()`.
- `PublicLandingContactReadRepository`: parameterized read lookup.

## 10. Caching Strategy & Redis Key Registry
Lock key: `lock:idempotency:public-anonymous:PLATFORM_SCOPED:POST /api/v1/landing/contact:{uuid}`.

## 11. Event Emitter & Consumer Registry
Emits `PUBLIC.CONTACT.SUBMITTED` via `events_outbox`. Consumes: none.

## 12. Background Jobs & Distributed Queue Tasks
Outbox relay handled by host `OutboxRelayService`.

## 13. Concurrency, Locks & Idempotency Rules
UUIDv4 `Idempotency-Key` required; replay returns `X-Cache: IDEMPOTENCY_HIT`; mismatched payload returns `409`.

## 14. Error & Exception Registry
- `400 VALIDATION.DTO.FAILED` / `IDEMPOTENCY.KEY.REQUIRED` / `IDEMPOTENCY.KEY.INVALID`
- `404 PUBLIC.CONTACT.NOT_FOUND`
- `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`
- `429 SYSTEM.RATE_LIMIT.EXCEEDED`

## 15. Security, PII & Audit Logging Requirements
Sanitized text & normalized email; RAG mapper omits raw email (`Rule 117`).

## 16. Approved External & Infrastructure Dependencies
`ApiResponse`, `TenantContext`, `EventPublisher`, `PinoLogger`, `RateLimitGuard`, `IdempotencyService`.

## 17. File Responsibility Map & Architecture Exceptions
All TS files carry `// RESPONSIBILITY:` + `// FLOW:` headers and obey `Rule 75` ceilings. No exceptions.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
No unresolved gaps in Wave 1.

## 19. Rule Compliance Checklist (35+ Verification Items)
WET isolation, `@/` imports, `HttpStatus.*`, `<= 63`-byte constraints, `en`/`hi` locales, 8-state mocks, RAG redaction.

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
`npm test -- landing-contact --runInBand` using `contact-tests/harness/landing-contact.harness.ts`.

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Register `PublicLandingContactEntity` in `DatabaseConfig` + `scripts/run-migrations.ts`.
2. Register `PublicLandingContactCreateTable1766476960000` in `MASTER_RUNTIME_MIGRATIONS`.
3. Import `LandingContactModule` in `PublicLandingModule`.
4. Register `/api/v1/landing/contact` in `ENDPOINT_SLA_REGISTRY`.

## 22. Deliverables & Version History
### Sub-Module Self-Audit & ZIP Compliance Gate (10/10 Required for Release)
All artifacts present. Live DB/Redis execution: `DEFERRED_TO_HOST_RUNTIME`.
### Version Changelog
- `1.0.0` (2026-12-23): Wave 1 implementation complete.
