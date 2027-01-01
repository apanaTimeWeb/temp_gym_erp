# platform-configuration-white-labeling-settings — Forbidden Rules

1. **Rule 0A.2:** Never export providers or import sibling business modules.
2. **Rule 0A.2:** Never write to `platform_gyms` or select owner PII (`email`, `phone`, `aadhaar_encrypted`).
3. **Rule 16:** Never rewrite applied migration `1766478040000`; use forward additive migrations only.
4. **Rule 17:** Never interpolate `search` without `ESCAPE '\\'` parameterization.
5. **Rule 95:** Never re-declare `PlatformDomainStatus` or `PlatformDomainSslStatus` inside entity files.
6. **Rule 103:** Never mutate domain status without durable PG `IdempotencyService.executeOnce()` and `FOR UPDATE OF d`.
