# landing-booking — API & Event Contract

- **Endpoint:** `POST /api/v1/landing/bookings` (`@Public()`, `@Idempotent()`, `PUBLIC_FORM`, `TIER_2_STANDARD_CRUD`)
- **Request:** `{ name, email, phone, date, type: 'trial' | 'membership' | 'class' }`
- **Success (`201`):** `{ success: true, message, data: null, requestId }`
- **Event:** `PUBLIC.BOOKING.SUBMITTED` (`events_outbox`)
- **Table:** `MASTER_DB.public_bookings`
