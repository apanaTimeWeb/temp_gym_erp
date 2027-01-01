# landing-booking — Forbidden Violations

## 1. Sibling Sub-Module Isolation Violations (P0 Architecture Failure)
- Importing from `landing-contact` or `landing-experience`.

## 2. Shared Folder & DRY Violations (P0 Architecture Failure)
- Creating `common/`, `shared/`, or barrel `index.ts` files (`Rule 84`).

## 3. Multi-Tenancy & Security Violations (P0 Security Failure)
- Removing `@Idempotent()` or `@RateLimitTier(PUBLIC_FORM)` from `POST /api/v1/landing/bookings`.
- Emitting raw `email` or `phone` in RAG markdown projections or logs (`Rule 117`).
- Emitting `statusCode` on 2xx responses (breaks `PublicLandingNullApiResponseSchema.strict()`).
