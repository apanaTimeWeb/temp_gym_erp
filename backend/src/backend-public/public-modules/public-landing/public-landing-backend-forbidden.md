# public-landing — Master Domain Forbidden Directives

1. **NO sibling imports (`Rule 0A.2`):** `landing-booking`, `landing-contact`, and `landing-experience` MUST NEVER import each other's controllers, services, DTOs, mappers, entities, or repositories.
2. **NO shared/common folders (`Rule 0`):** Zero `common/`, `shared/`, or barrel `index.ts` files (`Rule 84`).
3. **NO `statusCode` on 2xx envelopes (`Rule 28` + Frontend `.strict()` parity):** Never emit `statusCode` on successful responses.
4. **NO unvalidated public mutations (`Rule 103` & `Rule 44`):** Never remove `@Idempotent()` or `@RateLimitTier(RATE_LIMIT_TIERS.PUBLIC_FORM)` from public POST endpoints.
5. **NO raw PII in RAG/logs (`Rule 117` & `Rule 14`):** Never emit raw email or phone values in RAG markdown projections or structured log payloads.
