---
module: platform-configuration-settings-general
role: superadmin
domain: superadmin-platform-configuration
database: MASTER_DB
tables_owned:
  - platform_settings
routes:
  - GET /api/v1/superadmin/settings
  - GET /api/v1/superadmin/settings/governance
  - PATCH /api/v1/superadmin/settings/:id
events:
  - SUPERADMIN.PLATFORM_SETTING.UPDATED
exports: []
status: IMPLEMENTED_AND_PG19_VERIFIED
version: 1.0.0
---

# platform-configuration-settings-general — Backend Feature Specification

## 1. Purpose
Owns `MASTER_DB.platform_settings` CRUD read/update operations and real DB-backed governance buckets for Superadmin.

## 2. Boundary & Ownership
Strict 1:1 owner for FE `platform_configuration_settings_general`. Zero `exports:`, zero sibling imports.

## 3. Endpoints
- `GET /api/v1/superadmin/settings` (`?format=rag` supported, write-only secrets redacted to `''`)
- `GET /api/v1/superadmin/settings/governance` (static route before `/:id`, secret values rendered as `Configured`/`Not configured`)
- `PATCH /api/v1/superadmin/settings/:id` (`@Idempotent()`, `FOR UPDATE`, AES-256-GCM encryption for sensitive keys)

## 4. Database Schema
Reuses applied `1766477980000` plus forward additive `1766478880000` (`category`, `data_type`, `is_sensitive`, `value_encrypted`, checks, index).

## 5. Compatibility With Downstream Readers
Read-only consumers (`audit-compliance-dashboard` Unit 09 `default_tax_rate`, `billing-invoices-management` Unit 12 `invoice_recovery_policy`) keep reading `setting_value_json`. Numeric updates to keys holding `taxRate` keep `taxRate` synchronized.

## 6. Domain Layer
Pure `PlatformSettingDomainModel`, `isSensitiveSettingKey`, `isSettingValueValid`, `buildUpdatedSettingJson`, `extractSettingDisplayValue`, `buildGovernanceBuckets`.

## 7. Security & Encryption
AES-256-GCM ciphertext (`AesEncryptionService`) persisted solely in `value_encrypted`. SHA-256 `valueFingerprint` stored in `idempotency_keys` instead of raw secret text.

## 8. Authentication & RBAC
`@Roles(UserRole.SUPERADMIN)`, `@ApiBearerAuth('jwt')`, `@CurrentUser()` explicit `401` checks.

## 9. Validation
`ValidationPipe` strict DTO (`value: string`, max `4000`) + `ParseUUIDPipe` + type validation against DB `data_type`.

## 10. Transactions & Concurrency
`UnitOfWorkService.execute()` + `SELECT ... FOR UPDATE` + atomic outbox & audit log inserts.

## 11. Idempotency
`IdempotencyService.executeOnce()` with `PLATFORM_SCOPED`, SHA-256 payload fingerprint, `X-Cache: IDEMPOTENCY_HIT` replay header, `409` on mismatch.

## 12. Events & Outbox
`SUPERADMIN.PLATFORM_SETTING.UPDATED` (`gym_id = NULL`, zero secret/value payload).

## 13. Audit Trail
Immutable `audit_logs` entry recording `actor_id`, `actor_role`, `ip_address`, `entity_id`, and safe metadata only.

## 14. RAG Support (Rule 117)
`mapSettingsToRag()` outputs `[REDACTED_OR_EMPTY]` for empty/sensitive values; `mapGovernanceToRag()` outputs escaped Markdown buckets.

## 15. Error Handling & Localization
Typed exceptions with 3-part `errorCode` and `messageKey`; split `en`/`hi` JSON locales merged into `dist/locales/{en,hi}.json`.

## 16. Rate Limiting & SLA
All `3` routes registered in `endpoint-sla.registry.ts` (`TIER_2_STANDARD_CRUD`, `200ms`) with `@RateLimitTier`.

## 17. OpenAPI / Swagger
`@ApiTags`, `@ApiBearerAuth`, `@ApiHeader('Idempotency-Key')`, `@ApiOperation`, `@ApiResponse`.

## 18. Mocks, Harness & Seed
8-state mock catalog, standalone NestJS harness, deterministic idempotent `seedPlatformSettingsPg`.

## 19. Unit & Contract Tests
Offline unit spec (`redaction`, `encryption`, `validation`, `404`, `taxRate` sync) and contract spec (`zero exports`, `401` guards).

## 20. Live Verification
Disposable PG 19 script covers `35` migrations, `down/up`, empty DB, seed idempotency, typed validation, encryption-at-rest, zero plaintext leak, replay/mismatch `409`, `default_tax_rate` sync, and audit/outbox assertions.

## 21. Core Slots (`7/7`)
`MasterDataSourceProvider`, `UnitOfWorkService`, `IdempotencyService`, `TenantContextService`, `AesEncryptionService`, `AuditLogEntity`, `EventsOutboxEntity`.

## 22. Known Deferred Items
Live Redis (`6379` closed locally), global `nestjs-i18n` `ValidationExceptionFilter` lookup of `messageKey`, static FE Changelog copy (`v2.4.1`/`v2.4.0`), live NestJS/Next.js HTTP servers, browser/axe/CWV & Python E2E suites.
- `1.0.1` (2026-12-28): Unit 24 re-audit added `ResponseInterceptor` JSON + secret-free `?format=rag` contract test.
