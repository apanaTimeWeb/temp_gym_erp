# landing-contact — API & Event Contract

- **Endpoint:** `POST /api/v1/landing/contact` (`@Public()`, `@Idempotent()`, `PUBLIC_FORM`, `TIER_2_STANDARD_CRUD`)
- **Headers:** `Idempotency-Key` (UUIDv4, accepts `X-Idempotency-Key` fallback); replays emit `X-Cache: IDEMPOTENCY_HIT`
- **Request:** `{ name, email, message }` (strings trimmed; rejects empty-after-sanitize `name`/`message`; idempotency hashes normalized payload)
- **Errors:** `400` validation / `PUBLIC.CONTACT.INVALID_CONTENT`, `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`, `429` rate limit exceeded (`RATE_LIMIT_TIERS.PUBLIC_FORM`, documented via `@ApiResponse`)
- **Success (`201`):** `{ success: true, message, data: null, requestId }` (omits `statusCode` and `meta`)
- **Event:** `PUBLIC.CONTACT.SUBMITTED` (`events_outbox`)
- **Table:** `MASTER_DB.public_contacts`
- **Frontend Pairing:** `frontend/src/app/frontend_public/public_landing/landing_contact` (`PUBLIC_LANDING_CONTACT_API.CONTACT = '/api/v1/landing/contact'`, resolved via `env.NEXT_PUBLIC_API_URL`)
