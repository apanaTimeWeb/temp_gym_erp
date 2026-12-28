---
feature: "superadmin-communication-messaging-center"
owner_role: "superadmin"
module_version: "1.0.0"
api_contract_source: "communication-messaging-center-backend-contract.md"
last_verified_date: "2026-12-23"
last_verified_commit: "HEAD"
documentation_status: "COMPLETE"
portability_score: "10/10"
---

# Superadmin Communication Messaging Center — Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**:
  - Owns direct platform-to-tenant message history (`GET /superadmin/messaging/messages`) with search, channel, UTC date bounds, pagination, and PII-free `?format=rag`.
  - Owns PII-free active gym lookup (`GET /superadmin/messaging/tenants`) returning `{ id, name, plan }`.
  - Owns idempotent direct message queueing (`POST /superadmin/messaging/messages`) persisting `status = 'QUEUED'`, `sent_at = NULL`, server-derived `recipient`, and emitting `SUPERADMIN.MESSAGE.QUEUED`.
- **Non-Scope / Delegated**:
  - Auth, JWT guards, request context, and envelope wrapping delegated to host `@/core/*`.
  - External Email/SMS/WhatsApp dispatch belongs to host outbox relay workers (deferred to host runtime; never fakes `SENT`).
  - Legacy `?tab=notifications` redirects to `communication-notifications` (`Unit 17`); sibling broadcast campaigns remain in `communication-broadcasts-campaigns` (`Unit 15`).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
| --- | --- | --- |
| `communication-messaging-center.module.ts` | NestJS Module | Registers controllers & providers (zero `exports`) |
| `messaging-center-controllers/superadmin-messaging-center-{query,command}.controller.ts` | Controllers | CQRS read/write endpoints under `/api/v1/superadmin/messaging` |
| `messaging-center-services/superadmin-messaging-center-{query,orchestrator}.service.ts` | Services | `buildPaginationMeta()` + `IdempotencyService` + `UnitOfWork` |
| `messaging-center-repositories/platform-message.entity.ts` | TypeORM Entity | `MASTER_DB.platform_messages` schema (`@Column({ comment })`) |
| `messaging-center-repositories/superadmin-messaging-center-{read,write}.repository.ts` | Repositories | Parameterized SQL reads & transactional `QUEUED` writes |
| `messaging-center-repositories/superadmin-messaging-center-audit.utils.ts` | Helper | Shared PII-free SELECT + outbox/audit writer |
| `messaging-center-dto/superadmin-messages-{list-query,create}.dto.ts` | DTOs | `PaginationQueryDto` + strict `class-validator` compose DTO |
| `messaging-center-domain/superadmin-messaging-center.domain.ts` | Domain Rules | LIKE escape, UTC date bounds, server contact resolution |
| `messaging-center-mappers/superadmin-messaging-center{,-rag}.mapper.ts` | Mappers | Row→Domain→Wire + PII-free `?format=rag` markdown |
| `messaging-center-constants/superadmin-messaging-center.{constants,enums}.ts` | Constants & Enums | Error codes, events, limits, DB enums (Rule 95) |
| `messaging-center-exceptions/superadmin-messaging-center.exceptions.ts` | Exceptions | Typed `HttpException` with `messageKey` (Rules 6, 107) |
| `messaging-center-locales/{en,hi}/superadmin-messaging-center-{errors,messages}.json` | Locales | Active `en` + `hi` namespaced JSON files |
| `messaging-center-migrations/1766477680000-*.ts`, `1766478700000-*.ts` | Migrations | Table creation + additive enum/subject/scheduled_at migration |
| `messaging-center-tests/` | Tests | Unit, contract, 8-state fixtures, harness, idempotent seed |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
| --- | --- | --- | --- | --- | --- |
| `superadmin-messaging-center-query.controller.ts` | `GET` | `/api/v1/superadmin/messaging/messages` | Paginated message log (`?format=rag`) | 200, 400, 401, 403 | `JwtAuthGuard`, `RolesGuard(SUPERADMIN)` |
| `superadmin-messaging-center-query.controller.ts` | `GET` | `/api/v1/superadmin/messaging/tenants` | PII-free active gym lookup | 200, 401, 403 | `JwtAuthGuard`, `RolesGuard(SUPERADMIN)` |
| `superadmin-messaging-center-command.controller.ts` | `POST` | `/api/v1/superadmin/messaging/messages` | Queue message (`@Idempotent`, `QUEUED`) | 201, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(SUPERADMIN)` |

## 4. Frozen API Contract
- `GET /superadmin/messaging/messages`: `ApiSuccess<TenantMessageWireItem[]>` + `meta: PaginationMeta` (no raw `recipient` PII).
- `GET /superadmin/messaging/tenants`: `ApiSuccess<{ id, name, plan }[]>`.
- `POST /superadmin/messaging/messages`: Body `{ tenantId, tenantName, channel, subject, body }` → `201` `ApiSuccess<TenantMessageWireItem>` (`status: 'QUEUED'`, `sentAt: null`).

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- **Messages Table / Mobile Cards**: `id`, `tenantId`, `tenantName`, `channel`, `subject`, `body`, `status`, `sentAt`, `scheduledAt`, `createdAt`.
- **Tenant Dropdown**: `id`, `name`, `plan`.
- **Filters**: `search` (debounced `300ms`), `channel`, `startDate`, `endDate`, `page`, `limit`.

## 6. Query & Mutation Flow / Key Sequences
1. `GET /messages` validates query DTO, filters on `deleted_at IS NULL`, escaped `ILIKE`, explicit enum cast `::"plat_msg_channel_enum"`, UTC date bounds on `COALESCE(sent_at, scheduled_at, created_at)`, joins `platform_gyms.gym_name`, wraps with `buildPaginationMeta()`.
2. `POST /messages` runs `IdempotencyService.executeOnce()` → `UnitOfWork` → verifies active `platform_gyms` row → resolves internal `recipient` server-side → inserts `QUEUED` row → writes `events_outbox` + `audit_logs` atomically.

## 7. Permissions, RBAC & Tenant Isolation Rules
| Endpoint | Required Role | Database Scope |
| --- | --- | --- |
| All 3 endpoints | `UserRole.SUPERADMIN` | `PLATFORM_SCOPED` (`MASTER_DB` only via `MasterDataSourceProvider`) |

## 8. Data and State Architecture
- Owned table: `MASTER_DB.platform_messages` (`PK_platform_messages`, `FK_plat_msg_gyms_gym_id`, `IDX_plat_msg_gym_status`, `IDX_plat_msg_created_at`).
- Soft-delete policy: `deleted_at IS NULL` enforced on every read query (`Rule 29`).

## 9. Repository Layer & Query Methods
- Split `read` / `write` repositories + `audit.utils.ts`.
- Zero N+1 (`LEFT JOIN platform_gyms`), 100% parameterized SQL (`Rule 92`).

## 10. Caching Strategy & Redis Key Registry
- Read-through `GET` caching disabled (`NOT_APPLICABLE`); Redis infra host-managed (`DEFERRED_TO_HOST_RUNTIME`).

## 11. Event Emitter & Consumer Registry
- Emitted event: `SUPERADMIN.MESSAGE.QUEUED` (`events_outbox` -> Redis Streams).
- Consumed events: None.

## 12. Background Jobs & Distributed Queue Tasks
- External Email/SMS/WhatsApp delivery worker deferred to host runtime; zero local `@Cron()`.

## 13. Concurrency, Locks & Idempotency Rules
- Durable PostgreSQL `Idempotency-Key` UUIDv4 replay + `409` payload mismatch on `POST /messages` (`Rule 103`).

## 14. Error & Exception Registry
| Exception Class | Error Code | HTTP Status | `messageKey` |
| --- | --- | --- | --- |
| `SuperadminMessageUnauthenticatedException` | `MESSAGE.AUTH.UNAUTHENTICATED` | `HttpStatus.UNAUTHORIZED` | `errors.messaging_center.unauthenticated` |
| `SuperadminMessageTenantNotFoundException` | `MESSAGE.TENANT.NOT_FOUND` | `HttpStatus.NOT_FOUND` | `errors.messaging_center.tenantNotFound` |
| `SuperadminMessageInvalidPayloadException` | `MESSAGE.PAYLOAD.INVALID` | `HttpStatus.BAD_REQUEST` | `errors.messaging_center.invalidPayload` |
| `SuperadminMessageConflictException` | `MESSAGE.RECORD.CONFLICT` | `HttpStatus.CONFLICT` | `errors.messaging_center.conflict` |

## 15. Security, PII & Audit Logging Requirements
- Internal `recipient` column (`owner_email`/`phone`) is NEVER selected or returned in API/RAG responses (`Rule 35`).
- Immutable `audit_logs` entry logs `channel`, `status: 'QUEUED'`, `subjectLength` (no body/PII secret leakage, `Rule 30`).

## 16. Approved External & Infrastructure Dependencies
- Core slots (`6/7`): `ApiResponse`, `TenantContext`, `RolesGuard`, `RateLimitGuard`, `IdempotencyService`, `UnitOfWorkService`.
- Sibling dependencies: **NONE**.
- Same-DB reads: `MASTER_DB.platform_gyms`, `events_outbox`, `audit_logs`.

## 17. File Responsibility Map & Architecture Exceptions
- Every `.ts` file starts with `// RESPONSIBILITY:` + `// FLOW:` (`Rules 76, 79`). Zero Rule 75 exceptions required.

## 18. ADR & Known Contract Gaps
- **ADR-001 (Truthful `QUEUED` Dispatch)**: `POST /messages` never fakes `SENT`/`sentAt`; rows persist `QUEUED` + outbox event (`Rule 113`).
- **Legacy Metadata**: `WHATSAPP_*` constants retained in FE `url_config.ts` are unused metadata (no active backend calls).
- **Host Gap**: Global `ValidationExceptionFilter` passes `body.message` rather than translating `body.messageKey` via `nestjs-i18n` yet.

## 19. Rule Compliance Checklist
- [x] `Rule 0A.2` / `0I` / `0H`: Autonomous depth-1 sub-module, zero sibling imports, canonical doc trio
- [x] `Rule 75`: All files within line caps
- [x] `Rule 80` / `115`: Full JSDoc + `@Column({ comment })`
- [x] `Rule 89`: `MessageDomainModel` separation
- [x] `Rule 94`: `PaginationQueryDto` + `buildPaginationMeta()`
- [x] `Rule 95`: Enums extracted to constants + forward migration enum alignment
- [x] `Rule 103`: Durable PG `Idempotency-Key` on `POST /messages`
- [x] `Rule 107`: Active `en`/`hi` `errors`+`messages` locales + `messageKey`
- [x] `Rule 113`: Truthful `QUEUED` status (no fake send)
- [x] `Rule 117`: PII-free `?format=rag` markdown

## 20. Standalone Run, Mock & Test Harness
- Harness: `messaging-center-tests/harness/superadmin-messaging-center.harness.ts`.
- Seed: `messaging-center-tests/harness/communication-messaging-center.seed.ts`.
- 8-state catalog: `messaging-center-tests/fixtures/superadmin-messaging-center.mock-scenarios.ts`.
- Command: `npx jest --runInBand src/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/`

## 21. Module Portability & Host Integration Guide
1. Copy `communication-messaging-center/` under `superadmin-communication/`.
2. Mount `CommunicationMessagingCenterModule` in `superadmin-communication.module.ts` (zero `exports`).
3. Register `1766477680000` + `1766478700000` in `master-runtime-migrations.registry.ts`, `PlatformMessageEntity` in `master-entities.registry.ts`, `SUPERADMIN.MESSAGE.QUEUED` in `event-registry.constants.ts`, and `3` routes in `endpoint-sla.registry.ts`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
| --- | --- | --- | --- |
| `1.0.0` | `2026-12-23` | Antigravity | Full Unit 16 implementation, additive migration `1766478700000`, truthful `QUEUED` queueing, PII-free wire/RAG, FE localization cleanup |
| `1.0.1` | `2026-12-28` | Antigravity | Added `ResponseInterceptor` JSON (no `statusCode`, preserves `meta`) + PII-free `?format=rag` contract test; live PG/Redis/relay remain `DEFERRED_TO_HOST_RUNTIME` |
