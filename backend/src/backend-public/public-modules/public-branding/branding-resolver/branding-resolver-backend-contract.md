# Submodule Contract — `branding-resolver`

## `GET /api/v1/public/branding?host=<hostname>`
- Auth: `@Public()` + `RATE_LIMIT_TIERS.PUBLIC_FORM`.
- Returns `ApiSuccess<PublicBrandingPayload>` with real `requestId`.
- Invalid/blank/unknown hosts return `DEFAULT_PUBLIC_BRANDING` (`isCustomDomain: false`).
- Supports `?format=rag` (`text/markdown; charset=utf-8`), omitting internal `gymId`.
