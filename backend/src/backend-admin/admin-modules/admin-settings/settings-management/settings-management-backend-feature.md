---
submodule: "settings-management"
role: "admin"
domain: "admin-settings"
module_version: "1.0.0"
database_target: "TENANT_DB"
tenant_scope: "GYM_SCOPED"
status: "SOURCE_COMPLETE_LOCAL_VERIFIED"
last_verified_date: "2026-12-29"
---

# `settings-management` — Backend Feature Documentation (22 Sections)

## 1. Purpose & Business Scope
Manages tenant-level gym configuration across 6 mutable sections (`profile`, `notifications`, `integration`, `gst`, `payment`, `general`) plus the read-only `roles-permissions` reference matrix for the Admin Settings workspace.

## 2. File Inventory & Rule 75 Line Ceilings
- `settings-management.module.ts` (`<=100L`)
- `management-constants/admin-settings-management.constants.ts`
- `management-types/admin-settings-management.types.ts`
- `management-exceptions/admin-settings-management.exceptions.ts`
- `management-domain/admin-settings-management.domain.ts` (`<=120L`)
- `management-dto/admin-settings-management-{sections-a,sections-b,request,response}.dto.ts` (`<=150L` each)
- `management-mappers/admin-settings-management{,-rag}.mapper.ts` (`<=120L` each)
- `management-repositories/tenant-setting.entity.ts` (`<=150L`) + `admin-settings-management-{read,write,roles-reference}.repository.ts` (`<=200L` each)
- `management-services/admin-settings-management-{security.utils,query.service,orchestrator.service}.ts`
- `management-controllers/admin-settings-management-{query,command}.controller.ts` (`<=200L` each)
- `management-migrations/1766478360000-AdminSettings-CreateTenantSettingsTable.ts`
- `management-locales/{en,hi}/admin-settings-management-{errors,messages}.json`
- `contracts/{core-contracts.stub.ts,required-core-contracts.json}`
- `management-tests/{fixtures,harness,unit}/`

## 3. Canonical Route Ownership (1:1 Parity)
| Method | Path | Controller | SLA Tier | Idempotency |
|---|---|---|---|---|
| GET | `/api/v1/admin/settings/fetchSettings` | `AdminSettingsManagementQueryController.fetchSettings` | TIER_2 (200ms) | No (`?format=rag` supported) |
| POST | `/api/v1/admin/settings/updateSettings` | `AdminSettingsManagementCommandController.updateSettings` | TIER_2 (200ms) | Yes (UUIDv4 header) |
| GET | `/api/v1/admin/settings/roles-permissions` | `AdminSettingsManagementQueryController.fetchRolesPermissions` | TIER_2 (200ms) | No (`?format=rag` supported) |

## 4. Request/Response Contract
Full 6-section response envelope matches `AdminSettingsResponseSchema`. Role codes returned by `roles-permissions` use canonical `SCREAMING_SNAKE_CASE` (`MANAGER`, `TRAINER`, `RECEPTIONIST`) per Rule 95 (`FCR-006`).

## 5. Validation & Bounds
Strict global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`).
- `phone`: 10 digits; `gstNumber`: `''` or 15 alphanumeric; `expiryReminderDays`/`absenceThresholdDays`: `1..30`; `sessionTimeoutMinutes`: `15..480`; `dataRetentionMonths`: `6..120`; `receiptPrefix`: max 6; allowlists for `taxRate`, `stateCode` (36 Indian GST codes), `timezone`, `language`, `dateFormat`, `backupFrequency`.
- `general.twoFactorAuth`: omitted from DTO and explicitly blocked in orchestrator (`400 SETTINGS.TWO_FACTOR.READ_ONLY`).

## 6. Database Placement & Schema Ownership
- Owned table: `TENANT_DB.tenant_settings` (`PK_tenant_settings`, `UQ_tenant_settings_key_active`).
- Zero cross-DB physical foreign keys. `MASTER_DB` reads go strictly through `MasterDataSourceProvider`.

## 7. Multi-Tenancy Isolation
Layer 1: `TenantDataSourceManagerService.getCurrentTenantDataSource()`.
Layer 2: `WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL` where `gymId` comes exclusively from `TenantContextService.getGymId()`.

## 8. Authentication, RBAC & Field Permissions
`@Roles(UserRole.ADMIN)` + `@ApiBearerAuth('jwt')` + explicit missing-actor `401`. `general.twoFactorAuth` is strictly read-only.

## 9. Secrets Encryption & Masking (Rules 35, 43, 53)
`integration.apiKey` and `payment.razorpayWebhookSecret` are encrypted at rest via `AesEncryptionService` (`apiKeyEncrypted`, `razorpayWebhookSecretEncrypted`), masked on GET (`••••••••last4` or `••••••••`), preserved intact when masked placeholder is echoed back, hashed with SHA-256 before `idempotency_keys`, and scrubbed to `[REDACTED]` in `audit_logs` and `events_outbox`.

## 10. URL Safety & SSRF Protection
`appStoreLink`/`playStoreLink` allow only `''` or strict `https://` without userinfo/control chars. `webhookUrl` additionally rejects `localhost`, `.local`, `.internal`, `metadata.google.internal`, loopback, link-local, RFC1918, and IPv6 private ranges.

## 11. Transactions, Locking & Concurrency
`UnitOfWorkService.execute()` wraps section reads/locks/writes + `business_timezone` sync + `audit_logs` + `events_outbox` in one `TENANT_DB` transaction. Rows are locked with `FOR UPDATE` in sorted `setting_key` order and upserted via `ON CONFLICT ("gym_id", "setting_key") WHERE "deleted_at" IS NULL`.

## 12. Idempotency (Rule 103)
`POST /api/v1/admin/settings/updateSettings` enforces RFC-4122 UUIDv4 `Idempotency-Key` (or `X-Idempotency-Key`) scoped by `(actorId, GYM:{gymId}, endpoint, key)`. Replay emits `X-Cache: IDEMPOTENCY_HIT`; changed payload returns `409 Conflict`.

## 13. Events & Audit Trail (Rules 30, 50)
Emits `SETTINGS.TENANT.UPDATED` (registered in `src/core/event-registry.constants.ts`) to `events_outbox` and writes redacted `old_value`/`new_value` to `audit_logs` in the same transaction.

## 14. Caching & Invalidation (Rule 106)
GET `fetchSettings` caches **only the masked wire payload** at `cache:admin:settings-management:{gymId}:settings` (TTL 300s). Invalidated strictly inside `session.onAfterCommit(...)`.

## 15. Timezone Handling (Rules 71, 124)
Updating `general.timezone` updates `tenant_settings.business_timezone` across all active rows for the gym atomically.

## 16. RAG Projection (Rule 117)
Both GET endpoints decorate `@RagResponse(...)` with local markdown mappers; secrets render strictly as `configured (masked)` or `not configured`.

## 17. Error Handling & Envelope Parity
All failures throw typed `HttpException` subclasses with `HttpStatus` enum, 3-part `SETTINGS.*.*` error codes, and `i18n` message keys. Raw SQL/stack/exception messages never leave logs or responses.

## 18. Localization (Rule 107)
Co-located `management-locales/{en,hi}/*.json` bundles merged into `dist/locales/{en,hi}.json`.

## 19. Rule 0I 5-Gate Qualification
- Gate 1 (Route): 1 canonical FE route `/frontend_admin/admin_settings/settings_management` (`PASS_COHESIVE_WORKFLOW_EXCEPTION` in FE §17).
- Gate 2 (Lifecycle): 1 owned table (`tenant_settings`) aggregate lifecycle.
- Gate 3 (Source count): 20 production source `.ts` files + 1 existing migration (21 total; below >25 mandatory split threshold).
- Gate 4 (Standalone tests): Isolated NestJS DI harness + 8-state catalog + unit/contract specs.
- Gate 5 (DI isolation): Zero sibling module imports, zero `.forRoot()`, zero barrels.

## 20. Test Strategy & Coverage Map
- `admin-settings-management-mock-scenarios.ts` (8 states)
- `settings-management.harness.ts` + `settings-management.seed.ts`
- `admin-settings-management.contract.spec.ts` (module isolation, RBAC, DTO bounds, `twoFactorAuth`, SSRF/HTTPS)
- `admin-settings-management.service.spec.ts` (tenant scope, secret encryption/masking/preserve, cache afterCommit, idempotency hash, DB failure fail-closed, roles reference, RAG masking)

## 21. Known Contract Gaps & Deferred Runtime
- `FCR-005`..`FCR-008` in `backend/FRONTEND_CHANGE_REQUIRED.md`.
- Dedicated 2FA endpoints (`/2fa/status`, `/enable`, `/disable`, `/verify`) are `CONTRACT_MISSING` — NOT invented.
- External Python E2E / Selenium omitted per user instruction.

## 22. Revision History
- `1.0.0` (2026-12-23): Initial full implementation, security hardening, docs, tests, and host wiring.
- `1.0.1` (2026-12-29, Unit 45 Combined Verification): Added `@Header('Cache-Control', 'no-store')` on both GET endpoints + metadata & `metadata.google.internal` SSRF assertions in `contract.spec.ts`; verified live `smart_gym_master` (4 tables, `platform_gyms` cols) and `smart_gym_tenant_audit_disposable` (`tenant_settings` 9 cols, upsert + timezone sync + `events_outbox` + `audit_logs`, `gymBUnchangedTz=true`, rolled back).
