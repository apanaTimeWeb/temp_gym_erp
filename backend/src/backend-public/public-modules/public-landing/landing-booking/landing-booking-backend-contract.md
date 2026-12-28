# landing-booking — API & Event Contract

- **Endpoint:** `POST /api/v1/landing/bookings` (`@Public()`, `@Idempotent()`, `PUBLIC_FORM`, `TIER_2_STANDARD_CRUD`)
- **Headers:** `Idempotency-Key` (UUIDv4, accepts `X-Idempotency-Key` fallback); replays emit `X-Cache: IDEMPOTENCY_HIT`
- **Request:** `{ name, email, phone, date, type: 'trial' | 'membership' | 'class' }` (strings trimmed; `date` requires explicit timezone offset, real calendar day, not past w/ 24h UTC grace; idempotency hashes normalized payload)
- **Errors:** `400` validation / `PUBLIC.BOOKING.INVALID_DATE` / `PUBLIC.BOOKING.INVALID_NAME`, `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`, `429` rate limit exceeded
- **Success (`201`):** `{ success: true, message, data: null, requestId }` (omits `statusCode` and `meta`)
- **Event:** `PUBLIC.BOOKING.SUBMITTED` (`events_outbox`)
- **Table:** `MASTER_DB.public_bookings`
