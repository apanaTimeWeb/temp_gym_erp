---
submodule: branding-resolver
role: public
domain: public-branding
db_plane: MASTER_DB
tenancy_scope: MASTER_GLOBAL
api_base: /api/v1/public/branding
status: repaired_unit_3
version: 1.0.0
---

# `branding-resolver` — Backend Feature Specification (22 Sections)

## 1. Identity & Purpose
Public read-only custom-domain branding resolver backed by `MASTER_DB.platform_custom_domains` + `platform_gyms`.

## 2. 1:1 Frontend Pairing
Consumed by public/white-label boot flows (`GET /api/v1/public/branding?host=...`).

## 3. Role & Plane Purity
`public` / `MASTER_DB` (`MASTER_GLOBAL` read-only).

## 4. Endpoints & Verbs
`GET /api/v1/public/branding` (+ `?format=rag`).

## 5. Authentication & Rate Limiting
`@Public()` + `@RateLimitTier(RATE_LIMIT_TIERS.PUBLIC_FORM)`.

## 6. DTO Validation
`PublicBrandingQueryDto` validates optional `host` (string, trimmed, max 253); domain regex enforces valid dotted hostnames.

## 7. Response Envelope & Request Correlation
Canonical `ApiSuccess<PublicBrandingPayload>` with real `TenantContextService.getRequestId()`.

## 8. Persistence & DDL Ownership
Zero DDL; read-only authorized query over `platform_custom_domains` and `platform_gyms`.

## 9. Migrations
None required.

## 10. Transactions & Concurrency
Read-only stateless query.

## 11. Security & Sanitization
`sanitizeLogoUrl()` blocks `javascript:`/`data:`/`//`; `sanitizePrimaryColor()` enforces `#RRGGBB`; filters `status='VERIFIED'`, `access_status='ACTIVE'`, `deleted_at IS NULL`.

## 12. Money & Currency Rules
Not applicable.

## 13. Timezone Rules
Not applicable.

## 14. Domain Events & Audit Logs
Read-only; zero events emitted.

## 15. Localization (EN/HI)
Co-located `branding-resolver-locales/{en,hi}/public-branding-resolver-{errors,messages}.json`.

## 16. Idempotency Classification
Safe read-only `GET` (no `Idempotency-Key` required).

## 17. File Ceiling & Rule 75 Compliance
All files sit strictly under Rule 75 line limits.

## 18. Isolation & Sibling Firewall
Zero sibling imports; `required-core-contracts.json` uses 5/7 slots.

## 19. Error Handling
Typed `PublicBrandingInvalidHostException` defined; public lookup misses return safe default branding.

## 20. Standalone Harness & Fixtures
8-state catalog (`ACTIVE`, `EMPTY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVER_500`, `TIMEOUT`).

## 21. Portability
Verified isolated via `contracts/core-contracts.stub.ts` and `contracts/required-core-contracts.json`.

## 22. Deliverables & Verification Status
4-tier tree, query DTO, read repo, sanitizer domain, mapper + RAG mapper, EN/HI locales, 8-state harness, and Jest tests delivered.
