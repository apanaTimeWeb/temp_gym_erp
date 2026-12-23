# public-landing — Master Domain Contract

| Method | Path | Owner Sub-Module | Auth | Idempotency | Rate Limit Tier | SLA Tier |
| --- | --- | --- | --- | --- | --- | --- |
| `POST` | `/api/v1/landing/bookings` | `landing-booking` | `@Public()` | UUIDv4 required | `PUBLIC_FORM` | `TIER_2_STANDARD_CRUD` (200ms) |
| `POST` | `/api/v1/landing/contact` | `landing-contact` | `@Public()` | UUIDv4 required | `PUBLIC_FORM` | `TIER_2_STANDARD_CRUD` (200ms) |

Emitted Events: `PUBLIC.BOOKING.SUBMITTED`, `PUBLIC.CONTACT.SUBMITTED`.
