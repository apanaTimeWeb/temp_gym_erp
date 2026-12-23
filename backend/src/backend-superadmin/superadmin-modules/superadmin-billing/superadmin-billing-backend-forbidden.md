# `superadmin-billing` — Domain Forbidden Actions

- **NO** `exports:` on `SuperadminBillingModule` or child leaf modules (`Rule 0A.2`).
- **NO** floating-point money math; persist integer minor units and ISO currency codes.
- **NO** skipping durable PostgreSQL `Idempotency-Key` enforcement on billing mutations (`Rule 103`).
- **NO** cross-module writes or sibling HTTP/service imports (`Rule 39A`).
- **NO** fake invoice download URLs when `pdf_object_key` is missing (`Rule 113`).
