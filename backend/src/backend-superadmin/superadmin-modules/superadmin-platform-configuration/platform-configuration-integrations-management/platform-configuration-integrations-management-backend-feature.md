---
role: superadmin
domain: superadmin-platform-configuration
submodule: platform-configuration-integrations-management
database: MASTER_DB
status: IMPLEMENTED_WAVE_2C_AUDITED_UNIT_22
version: 1.0.0
---

# platform-configuration-integrations-management — Autonomous Sub-Module Specification

## 1. Scope and Non-Scope
Owns `MASTER_DB.platform_integrations` and `MASTER_DB.platform_integration_api_keys`, read-only overview aggregation (`tenants`, `integrations`, real `events_outbox` webhooks, masked `keys`), and idempotent developer API-key minting (`POST /keys`). Non-scope: API key revocation endpoint (contract not yet defined by FE — honestly flagged).

## 2. Sub-Module Directory & Component Inventory
`integrations-management-{constants,types,exceptions,dto,domain,repositories,migrations,mappers,services,controllers,locales,tests,adapters}/`, `contracts/`, `platform-configuration-integrations-management.module.ts`, `AI_REPAIR_SCOPE.md`. Zero `exports:`.

## 3. Controller & Endpoint Inventory
- `SuperadminIntegrationsManagementQueryController`: `GET /api/v1/superadmin/integrations` (`@RagResponse`).
- `SuperadminIntegrationsManagementCommandController`: `POST /api/v1/superadmin/integrations/keys` (`@Idempotent()`, `201`).

## 4. Frozen API Contract
### Request Shapes
`SuperadminGenerateApiKeyDto` (`label` 3–100 chars, `tenantId` UUID, `scopes` non-empty subset of `READ`/`WRITE`).
### Response Shapes
Matches `SuperadminPlatformConfigurationIntegrationsResponseSchema` and `SuperadminGenerateApiKeyResultSchema` (`secretKey` returned once on initial `201`; redacted sentinel `[REDACTED_ONE_TIME_SECRET]` on idempotent replay).

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Integrations project `display_name` -> `name`, `config_json` -> `type`/`status`/`lastEvent`/`failedEvents`/`health`. API keys join `platform_gyms.gym_name` -> `tenant`, `revoked_at` -> `status`, `last_used_at` -> `lastUsed`, `rate_limit_label` -> `rateLimit`.

## 6. Query & Mutation Flow / Key Sequences
`HTTP` -> `JwtAuthGuard` -> `RolesGuard(SUPERADMIN)` -> `@CurrentUser()` `401` guard -> `IdempotencyService.executeOnce` (persists redacted body only) -> `UnitOfWork` (`ensureDeveloperApiIntegration`, `insertApiKey` hash-only, `events_outbox` + `audit_logs` with `ipAddress`).

## 7. Permissions, RBAC & Tenant Isolation Rules
Strictly `@Roles(UserRole.SUPERADMIN)`, `@ApiBearerAuth('jwt')`, explicit `@CurrentUser()` `401` guards; `PLATFORM_SCOPED` on `MASTER_DB`.

## 8. Data and State Architecture
Base migration `1766477860000` (untouched) + forward additive migration `1766478820000` (`gym_id` + `FK_plat_int_keys_gyms_gym_id`, `scopes` + `CHK_plat_int_keys_scopes_nn`, `last_used_at`, `rate_limit_label`, 2 indexes).

## 9. Repository Layer & Query Methods
- Read: `listActiveTenants`, `findActiveTenantById`, `listIntegrations`, `listWebhookOutbox`, `listApiKeys` (never selects `api_secret_encrypted` or `key_hash`).
- Write: `ensureDeveloperApiIntegration`, `insertApiKey`, `recordEventAndAudit`.

## 10. Caching Strategy & Redis Key Registry
Idempotency lock key on `POST /keys`; live Redis deferred (`REDIS_ENABLED=false`). No stale GET caching.

## 11. Event Emitter & Consumer Registry
Emits `SUPERADMIN.INTEGRATION_KEY.CREATED`.

## 12. Background Jobs & Distributed Queue Tasks
Live webhook HTTP dispatcher worker deferred to Wave 2D; `webhooks` reads real `events_outbox` rows (`WEBHOOK.%` / `SUPERADMIN.INTEGRATION%`).

## 13. Concurrency, Locks & Idempotency Rules
Durable PG `IdempotencyService.executeOnce` on `POST /keys` with **redacted** `response_body` (`[REDACTED_ONE_TIME_SECRET]`) so plaintext keys never touch PostgreSQL (`Rule 52` + `Rule 103`).

## 14. Error & Exception Registry
- `400 SUPERADMIN.INTEGRATION.INVALID_TENANT` / `VALIDATION.DTO.FAILED`
- `401 SUPERADMIN.INTEGRATION.UNAUTHENTICATED`
- `409 SUPERADMIN.INTEGRATION.DUPLICATE_KEY`

## 15. Security, PII & Audit Logging Requirements
`sk_live_` secret minted with `crypto.randomBytes(24)` and hashed via SHA-256 (`Rule 52`). Zero plaintext secret in `platform_integration_api_keys`, `idempotency_keys`, `audit_logs`, `events_outbox`, or RAG markdown (`Rule 117`). `api_secret_encrypted` and `owner_email`/`phone` never selected.

## 16. Approved External & Infrastructure Dependencies
`ApiResponse`, `TenantContext`, `UnitOfWorkService`, `IdempotencyService`, `MasterDataSourceProvider`, `RateLimitGuard`, `RolesGuard` (`7 / 7`).

## 17. File Responsibility Map & Architecture Exceptions
All TS files carry `// RESPONSIBILITY:` + `// FLOW:` headers and obey `Rule 75` line ceilings.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- ADR: Store ephemeral `secretKey` outside `idempotency_keys.response_body` so replay returns `[REDACTED_ONE_TIME_SECRET]` without persisting secrets.
- Gap: Key revocation endpoint (`DELETE` / `PATCH .../revoke`) not yet contracted on FE (`ui.key_revocation_requires_backend_contract`).
- Gap: Dedicated `platform_webhook_deliveries` table pending Wave 2D; current overview projects real `events_outbox` rows (`[]` when empty).

## 19. Rule Compliance Checklist (35+ Verification Items)
WET isolation, zero module exports, `@/` imports, `HttpStatus.*`, `ERROR_CATEGORIES.*`, `MasterDataSourceProvider`, `extractReturningRows<T>()`, `Rule 52` hash-only keys, `Rule 103` redacted idempotency, `Rule 107` split locales + `messageKey`, `Rule 115` `@Column({ comment })`, `Rule 117` escaped RAG, 8-state mocks.

## 20. Standalone Run, Mock & Test Harness
`npm test -- superadmin-integrations-management --runInBand`.

## 21. Module Portability & Host Integration Guide
Registered in `master-entities.registry.ts`, `master-runtime-migrations.registry.ts` (`34`), `SuperadminPlatformConfigurationModule`, `EVENT_REGISTRY`, and `ENDPOINT_SLA_REGISTRY`.

## 22. Deliverables & Version History
### Version Changelog
- `1.0.0` (2026-12-23): Wave 2C initial implementation, additive migration `1766478820000`, and Unit 22 combined audit complete.
- `1.0.1` (2026-12-28): Unit 22 re-audit replaced raw `throw new Error` in `write.repository.ts` with typed `SuperadminIntegrationAnchorUnavailableException` (`SUPERADMIN.INTEGRATION.ANCHOR_UNAVAILABLE`, EN/HI locales) and added `ResponseInterceptor` JSON + secret-free `?format=rag` contract test.
