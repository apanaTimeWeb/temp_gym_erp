# landing-contact — API & Event Contract

- **Endpoint:** `POST /api/v1/landing/contact` (`@Public()`, `@Idempotent()`, `PUBLIC_FORM`, `TIER_2_STANDARD_CRUD`)
- **Request:** `{ name, email, message }`
- **Success (`201`):** `{ success: true, message, data: null, requestId }`
- **Event:** `PUBLIC.CONTACT.SUBMITTED` (`events_outbox`)
- **Table:** `MASTER_DB.public_contacts`
