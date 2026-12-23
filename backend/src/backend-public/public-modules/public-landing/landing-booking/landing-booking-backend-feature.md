---
role: public
domain: public-landing
submodule: landing-booking
database: MASTER_DB
status: IMPLEMENTED_WAVE_1
version: 1.0.0
---

# landing-booking — Autonomous Sub-Module Specification

## 1. Scope and Non-Scope
Owns unauthenticated public booking intake (`POST /api/v1/landing/bookings`) and `MASTER_DB.public_bookings`. Non-scope: CRM triage UI, notifications delivery, contact inquiries (`landing-contact`).

## 2. Sub-Module Directory & Component Inventory
`booking-constants/`, `booking-types/`, `booking-exceptions/`, `booking-dto/`, `booking-domain/`, `booking-repositories/`, `booking-migrations/`, `booking-mappers/`, `booking-services/`, `booking-controllers/`, `booking-locales/{en,hi}/`, `booking-tests/{unit,fixtures,harness}/`, `contracts/`, `landing-booking.module.ts`.

## 3. Controller & Endpoint Inventory
- `PublicLandingBookingCommandController`: `POST /api/v1/landing/bookings` (`@Public()`, `@Idempotent()`, `@RateLimitTier(PUBLIC_FORM)`).

## 4. Frozen API Contract
### Request Shapes
`{ name: string, email: string, phone: string (10 digits), date: ISO-8601 datetime, type: 'trial' | 'membership' | 'class' }`.
### Response Shapes
`201 Created`: `{ success: true, message: string, data: null, requestId: uuid }` (no `statusCode` on 2xx). Error envelopes include `statusCode`, `error`, `errorCode`, `data: null`, `requestId`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Wire `type` (`'trial' | 'membership' | 'class'`) translates 1:1 via `PublicLandingBookingMapper` to DB enum `TRIAL | MEMBERSHIP | CLASS`. Envelope matches `PublicLandingNullApiResponseSchema.strict()`.

## 6. Query & Mutation Flow / Key Sequences
`HTTP POST` -> `GlobalValidationPipe` -> `RateLimitTier(PUBLIC_FORM)` -> `IdempotencyService.executeOnce` -> `UnitOfWork.execute` -> sanitize/normalize -> insert `public_bookings` + `events_outbox` (`PUBLIC.BOOKING.SUBMITTED`).

## 7. Permissions, RBAC & Tenant Isolation Rules
Public intake (`@Public()`), `PLATFORM_SCOPED` (`MASTER_DB`). Zero tenant DB routing required.

## 8. Data and State Architecture
Table: `MASTER_DB.public_bookings` (`id`, `created_at`, `updated_at`, `deleted_at`, `name`, `email`, `phone`, `booking_date`, `booking_type`, `status`). Enum types: `public_bookings_type_enum`, `public_bookings_status_enum`.

## 9. Repository Layer & Query Methods
- `PublicLandingBookingWriteRepository`: `createBooking()`, `enqueueSubmittedEvent()`.
- `PublicLandingBookingReadRepository`: parameterized read lookup for future admin/CRM consumption.

## 10. Caching Strategy & Redis Key Registry
No GET cache keys. Idempotency distributed lock key: `lock:idempotency:public-anonymous:PLATFORM_SCOPED:POST /api/v1/landing/bookings:{uuid}`.

## 11. Event Emitter & Consumer Registry
Emits `PUBLIC.BOOKING.SUBMITTED` via transactional `events_outbox`. Consumes: none.

## 12. Background Jobs & Distributed Queue Tasks
Outbox relay handled asynchronously by host `OutboxRelayService`.

## 13. Concurrency, Locks & Idempotency Rules
Mandatory UUIDv4 `Idempotency-Key` (or `X-Idempotency-Key`). Replay returns cached `201` with `X-Cache: IDEMPOTENCY_HIT`; mismatched payload returns `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`.

## 14. Error & Exception Registry
- `400 VALIDATION.DTO.FAILED` / `IDEMPOTENCY.KEY.REQUIRED` / `IDEMPOTENCY.KEY.INVALID` / `PUBLIC.BOOKING.INVALID_DATE`
- `404 PUBLIC.BOOKING.NOT_FOUND`
- `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH` / `IDEMPOTENCY.KEY.IN_PROGRESS`
- `429 SYSTEM.RATE_LIMIT.EXCEEDED`

## 15. Security, PII & Audit Logging Requirements
Inputs sanitized (`sanitizePlainText`, `normalizeEmail`, `normalizePhone`). `PublicLandingBookingRagMapper` redacts raw email/phone (`Rule 117`).

## 16. Approved External & Infrastructure Dependencies
`ApiResponse`, `TenantContext`, `EventPublisher`, `PinoLogger`, `RateLimitGuard`, `IdempotencyService` (`6 / 7` budget).

## 17. File Responsibility Map & Architecture Exceptions
Every `.ts` file carries `// RESPONSIBILITY:` + `// FLOW:` headers and adheres to `Rule 75` line limits. No architectural exceptions.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
ADR: `booking_type` stored uppercase in PostgreSQL while accepting lowercase wire values matching `PublicLandingBookingFormConstants`. No unresolved contract gaps.

## 19. Rule Compliance Checklist (35+ Verification Items)
WET isolation, `@/` imports, `HttpStatus.*` enum, `Rule 100` `<= 63`-byte constraints, partial soft-delete safety, `en`/`hi` locales, 8-state mock catalog, RAG PII redaction, strict `ApiSuccess<null>` without `statusCode`.

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
Run `npm test -- landing-booking --runInBand` using `booking-tests/harness/landing-booking.harness.ts`, `landing-booking.seed.ts`, and `fixtures/public-landing-booking-mock-scenarios.ts` (zero live DB/Redis required).

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Register `PublicLandingBookingEntity` in `DatabaseConfig` + `scripts/run-migrations.ts`.
2. Register `PublicLandingBookingCreateTable1766476900000` in `MASTER_RUNTIME_MIGRATIONS`.
3. Import `LandingBookingModule` in `PublicLandingModule`.
4. Add `/api/v1/landing/bookings` to `ENDPOINT_SLA_REGISTRY`.

## 22. Deliverables & Version History
### Sub-Module Self-Audit & ZIP Compliance Gate (10/10 Required for Release)
All source, migration, locales (`en`/`hi`), stubs, 8-state fixtures, harness, unit spec, `AI_REPAIR_SCOPE.md`, and docs present. Live PostgreSQL/Redis execution: `DEFERRED_TO_HOST_RUNTIME`.
### Version Changelog
- `1.0.0` (2026-12-23): Wave 1 implementation complete.
