---
role: public
domain: public-landing
database: MASTER_DB
status: IMPLEMENTED_WAVE_1
version: 1.0.0
---

# public-landing — Master Domain Backend Architecture

## 1. Domain Scope
Unauthenticated marketing/landing intake domain owning lead bookings (`public_bookings`) and contact inquiries (`public_contacts`) in `MASTER_DB`, plus the UI-only `landing-experience` shell container.

## 2. Sub-Modules
- `landing-booking/` — `POST /api/v1/landing/bookings` (`MASTER_DB.public_bookings`)
- `landing-contact/` — `POST /api/v1/landing/contact` (`MASTER_DB.public_contacts`)
- `landing-experience/` — UI-only (zero backend endpoints, zero tables)

## 3. Shared Invariants
- All mutating endpoints enforce `@Public()`, `@Idempotent()` UUIDv4 (`Rule 103`), and `@RateLimitTier(RATE_LIMIT_TIERS.PUBLIC_FORM)` (`Rule 44`).
- Strict wire response envelope: `{ success: true, message, data: null, requestId }` (NO `statusCode` on 2xx — matches `PublicLandingNullApiResponseSchema.strict()`).
- Every persistence transaction appends a durable 8-field event to `events_outbox` atomically (`Rule 8A.1`).
