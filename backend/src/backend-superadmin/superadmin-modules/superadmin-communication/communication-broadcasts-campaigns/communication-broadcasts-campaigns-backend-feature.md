---
feature: "superadmin-communication-broadcasts-campaigns"
owner_role: "superadmin"
module_version: "1.0.0"
api_contract_source: "communication-broadcasts-campaigns-backend-contract.md"
last_verified_date: "2026-12-23"
last_verified_commit: "HEAD"
documentation_status: "COMPLETE"
portability_score: "10/10"
---

# Superadmin Communication Broadcasts Campaigns — Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**:
  - Owns Superadmin platform broadcast campaign CRUD (`GET`, `POST`, `PATCH`, `DELETE`) backed by `MASTER_DB.platform_broadcasts`.
  - Owns PII-free active tenant picker (`GET /tenants`) and live active tenant recipient count (`GET /recipient-count`) read from `MASTER_DB.platform_gyms`.
  - Owns truthful per-gym delivery queueing (`POST /:id/deliveries/:recipientId`) inserting `PENDING` rows into `MASTER_DB.platform_broadcast_deliveries` and emitting `SUPERADMIN.BROADCAST.DELIVERY_REQUESTED` outbox events.
- **Non-Scope / Delegated**:
  - JWT verification, role enforcement, request context, and response envelope wrapping delegated to host `@/core/*` guards and interceptors.
  - External SMS, WhatsApp, and email transmission belongs to host relay workers (deferred to host runtime; this sub-module never claims fake delivery).
  - Sibling communication features (`communication-messaging-center`, `communication-notifications`) remain strictly outside this module boundary.

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
| --- | --- | --- |
| `communication-broadcasts-campaigns.module.ts` | NestJS Module | Registers controllers and providers (zero `exports`) |
| `broadcasts-campaigns-controllers/superadmin-broadcasts-query.controller.ts` | Query Controller | Handles `GET /`, `GET /tenants`, `GET /recipient-count` |
| `broadcasts-campaigns-controllers/superadmin-broadcasts-command.controller.ts` | Command Controller | Handles idempotent `POST`, `PATCH`, `DELETE`, and delivery queueing |
| `broadcasts-campaigns-services/superadmin-broadcasts-query.service.ts` | Query Service | Orchestrates read queries and `buildPaginationMeta()` |
| `broadcasts-campaigns-services/superadmin-broadcasts-orchestrator.service.ts` | Orchestrator | Runs `IdempotencyService.executeOnce()` + single-DB `UnitOfWork` |
| `broadcasts-campaigns-repositories/platform-broadcast.entity.ts` | TypeORM Entity | Schema definition for `MASTER_DB.platform_broadcasts` |
| `broadcasts-campaigns-repositories/platform-broadcast-delivery.entity.ts` | TypeORM Entity | Schema definition for `MASTER_DB.platform_broadcast_deliveries` |
| `broadcasts-campaigns-repositories/superadmin-broadcasts-read.repository.ts` | Read Repository | Non-fanout SQL reads with escaped `ILIKE` filters |
| `broadcasts-campaigns-repositories/superadmin-broadcasts-write.repository.ts` | Write Repository | Transactional create, locked update, and soft-delete |
| `broadcasts-campaigns-repositories/superadmin-broadcasts-delivery.repository.ts` | Delivery Repository | Idempotent `PENDING` delivery queue writer |
| `broadcasts-campaigns-repositories/superadmin-broadcasts-audit.utils.ts` | Repo Helper | Shared SELECT fragment, gym validator, outbox/audit writer |
| `broadcasts-campaigns-dto/superadmin-broadcasts-{list-query,create,update}.dto.ts` | DTOs | Strict `class-validator` + `PaginationQueryDto` inputs |
| `broadcasts-campaigns-domain/superadmin-broadcasts-campaigns.domain.ts` | Domain Rules | Pure status mapping, target dedup, schedule check, LIKE escape |
| `broadcasts-campaigns-mappers/superadmin-broadcasts-campaigns{,-rag}.mapper.ts` | Mappers | Row→Domain→Wire and PII-free `?format=rag` markdown |
| `broadcasts-campaigns-constants/superadmin-broadcasts-campaigns.{constants,enums}.ts` | Constants & Enums | Error codes, events, limits, DB enums (Rule 95) |
| `broadcasts-campaigns-exceptions/superadmin-broadcasts-campaigns.exceptions.ts` | Exceptions | Typed `HttpException` classes with `messageKey` (Rules 6, 107) |
| `broadcasts-campaigns-locales/{en,hi}/superadmin-broadcasts-campaigns-{errors,messages}.json` | Locales | Active `en` + `hi` namespaced translation files |
| `broadcasts-campaigns-migrations/1766477620000-*.ts`, `1766478640000-*.ts` | Migrations | Initial table creation + forward additive campaign columns |
| `broadcasts-campaigns-tests/` | Tests | Unit, contract, 8-state fixtures, harness, and idempotent seed |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
| --- | --- | --- | --- | --- | --- |
| `superadmin-broadcasts-query.controller.ts` | `GET` | `/api/v1/superadmin/broadcasts` | Paginated campaign list (`?format=rag`) | 200, 400, 401, 403 | `JwtAuthGuard`, `RolesGuard(SUPERADMIN)` |
| `superadmin-broadcasts-query.controller.ts` | `GET` | `/api/v1/superadmin/broadcasts/tenants` | PII-free active gym picker | 200, 401, 403 | `JwtAuthGuard`, `RolesGuard(SUPERADMIN)` |
| `superadmin-broadcasts-query.controller.ts` | `GET` | `/api/v1/superadmin/broadcasts/recipient-count` | Live active gym count | 200, 401, 403 | `JwtAuthGuard`, `RolesGuard(SUPERADMIN)` |
| `superadmin-broadcasts-command.controller.ts` | `POST` | `/api/v1/superadmin/broadcasts` | Create campaign (`@Idempotent`) | 201, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(SUPERADMIN)` |
| `superadmin-broadcasts-command.controller.ts` | `PATCH` | `/api/v1/superadmin/broadcasts/:id` | Update campaign (`@Idempotent`) | 200, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(SUPERADMIN)` |
| `superadmin-broadcasts-command.controller.ts` | `DELETE` | `/api/v1/superadmin/broadcasts/:id` | Soft-delete returning `data: {}` | 200, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(SUPERADMIN)` |
| `superadmin-broadcasts-command.controller.ts` | `POST` | `/api/v1/superadmin/broadcasts/:id/deliveries/:recipientId` | Queue `PENDING` delivery + outbox | 200, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(SUPERADMIN)` |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Method | Request DTO | Validated Fields |
| --- | --- | --- | --- |
| `GET /superadmin/broadcasts` | `GET` | `SuperadminBroadcastsListQueryDto` | `page`, `limit` (default 10, max 100), `format` (`json\|rag`), `search?`, `status?` (`ALL\|DRAFT\|SCHEDULED\|SENT\|FAILED`) |
| `POST /superadmin/broadcasts` | `POST` | `SuperadminBroadcastCreateDto` | `title` (3–160), `content` (5–5000), `targetGymIds` (UUID[]), `status` (`DRAFT\|SCHEDULED\|SENT`), `scheduledDate?` (ISO, `""`→`undefined`), `channel?`, `audience?` |
| `PATCH /superadmin/broadcasts/:id` | `PATCH` | `SuperadminBroadcastUpdateDto` | Partial subset of create DTO |

### Response Shapes
- `GET /superadmin/broadcasts`: `ApiSuccess<BroadcastWireItem[]>` with `meta: PaginationMeta` (or `text/markdown` on `?format=rag`).
- `GET /superadmin/broadcasts/tenants`: `ApiSuccess<{ id, name, plan }[]>` (`ownerName`/`phone` omitted for PII minimization).
- `GET /superadmin/broadcasts/recipient-count`: `ApiSuccess<{ count: number }>`.
- `POST /` & `PATCH /:id`: `ApiSuccess<BroadcastWireItem>`.
- `DELETE /:id`: `ApiSuccess<Record<string, never>>` (`data: {}` matching FE `z.object({}).passthrough()`).
- `POST /:id/deliveries/:recipientId`: `ApiSuccess<{ broadcast, recipientId, deliveryStatus: 'PENDING' | 'DELIVERED' | 'FAILED', deliveredAt: string | null }>`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- **Table Columns & Mobile Cards**: `id`, `title`, `content`, `status`, `targetGymIds`, `scheduledDate`, `sentDate`, `totalRecipients`, `deliveredCount`, `failedCount`, `audience`.
- **Target Picker Modal**: `id`, `name`, `plan` (`ownerName`/`phone` optional in FE Zod schema; intentionally omitted for privacy).
- **Queue Modal**: `broadcast`, `recipientId`, `deliveryStatus` (`PENDING` mapped honestly to `QUEUED`), `deliveredAt`.
- **Filter Controls**: `search` (debounced >=300ms), `status` (`ALL|DRAFT|SCHEDULED|SENT|FAILED`), `page`, `limit`.

## 6. Query & Mutation Flow / Key Sequences
1. `GET` flows verify `UserRole.SUPERADMIN`, validate DTO via `GlobalValidationPipe`, execute parameterized SQL (non-fanout aggregated subquery on `platform_broadcast_deliveries`), map via `BroadcastDomainModel`, wrap with `buildPaginationMeta()`.
2. Mutation flows require `Idempotency-Key` (or `X-Idempotency-Key`), execute `IdempotencyService.executeOnce()` with PostgreSQL durability (`409` on payload mismatch, `X-Cache: IDEMPOTENCY_HIT` on replay), run inside `UnitOfWork`, lock row (`FOR UPDATE`), write `events_outbox` + `audit_logs` atomically.
3. Delivery queueing validates target inclusion (empty `targetGymIds` = all active gyms), verifies active gym existence, inserts `PENDING` delivery with `ON CONFLICT DO NOTHING`, and emits `SUPERADMIN.BROADCAST.DELIVERY_REQUESTED`.

## 7. Permissions, RBAC & Tenant Isolation Rules
| Endpoint | Required Role | Database Scope |
| --- | --- | --- |
| All 7 endpoints | `UserRole.SUPERADMIN` | `PLATFORM_SCOPED` (`MASTER_DB` only via `MasterDataSourceProvider`; exempt from `gym_id` tenant filter per Rule 0G/39A) |

## 8. Data and State Architecture
- **Owned Tables (`MASTER_DB`)**:
  - `platform_broadcasts` (`PK_platform_broadcasts`, `IDX_plat_bcast_status_sched`, `IDX_plat_bcast_status_cr`, `CHK_plat_bcast_targets_arr`).
  - `platform_broadcast_deliveries` (`PK_plat_broadcast_deliveries`, `FK_plat_bcast_del_bc_id`, `FK_plat_bcast_del_gym_id`, `UQ_plat_bcast_del_bc_gym`).
- **Soft-Delete Policy**: `deleted_at IS NULL` enforced on every read/update/lock/count query (Rule 29).

## 9. Repository Layer & Query Methods
- Concern-based split: `read`, `write`, `delivery` repositories + shared `audit.utils.ts` helper.
- Zero N+1 queries: delivery counts computed in a single grouped `LEFT JOIN` subquery (Rule 34).
- All user parameters bound via `$1, $2, ...` with explicit `ESCAPE '\\'` on `ILIKE` (Rule 92).

## 10. Caching Strategy & Redis Key Registry
- Read-through `GET` response caching is currently disabled (`NOT_APPLICABLE` — no business cache keys created).
- Redis infrastructure (`SETNX` locks, rate limiting) is host-managed (`DEFERRED_TO_HOST_RUNTIME` locally when `REDIS_ENABLED=false`).

## 11. Event Emitter & Consumer Registry
- **Emitted Events (`events_outbox` -> Redis Streams)**:
  - `SUPERADMIN.BROADCAST.CREATED`
  - `SUPERADMIN.BROADCAST.UPDATED`
  - `SUPERADMIN.BROADCAST.DELETED`
  - `SUPERADMIN.BROADCAST.DELIVERY_REQUESTED`
- **Consumed Events**: None.

## 12. Background Jobs & Distributed Queue Tasks
- External relay/delivery worker is deferred to host runtime; no local `@Cron()` or BullMQ worker runs inside this sub-module.

## 13. Concurrency, Locks & Idempotency Rules
- Pessimistic `SELECT ... FOR UPDATE` on `platform_broadcasts` inside `update()` and `queueDelivery()` (Rule 41).
- `ON CONFLICT ("broadcast_id", "gym_id") WHERE "deleted_at" IS NULL DO NOTHING` prevents duplicate delivery rows under race conditions.
- `Idempotency-Key` UUIDv4 enforced across all 4 write routes via `IdempotencyService` (Rule 103).

## 14. Error & Exception Registry
| Exception Class | Domain Error Code | HTTP Status | i18n `messageKey` |
| --- | --- | --- | --- |
| `SuperadminBroadcastUnauthenticatedException` | `BROADCAST.AUTH.UNAUTHENTICATED` | `HttpStatus.UNAUTHORIZED` | `errors.broadcasts_campaigns.unauthenticated` |
| `SuperadminBroadcastNotFoundException` | `BROADCAST.RECORD.NOT_FOUND` / `BROADCAST.TARGET_GYM.NOT_FOUND` | `HttpStatus.NOT_FOUND` | `errors.broadcasts_campaigns.notFound` |
| `SuperadminBroadcastInvalidPayloadException` | `BROADCAST.PAYLOAD.INVALID` / `BROADCAST.RECIPIENT.NOT_TARGETED` | `HttpStatus.BAD_REQUEST` | `errors.broadcasts_campaigns.invalidPayload` |
| `SuperadminBroadcastConflictException` | `BROADCAST.RECORD.CONFLICT` | `HttpStatus.CONFLICT` | `errors.broadcasts_campaigns.conflict` |

## 15. Security, PII & Audit Logging Requirements
- `GET /tenants` omits `ownerName` and `phone` PII; only `id`, `name`, `plan` are projected (Rule 35).
- Every create, update, soft-delete, and delivery queue writes an immutable row to `audit_logs` with `actor_id`, `actor_role`, `correlation_id`, and `ip_address` (Rule 30).
- Zero raw `process.env`, zero `console.log`, zero request-body logging (Rules 13, 14).

## 16. Approved External & Infrastructure Dependencies
- **Core / Infra Slots (`6/7`)**: `ApiResponse`, `TenantContext`, `RolesGuard`, `RateLimitGuard`, `IdempotencyService`, `UnitOfWorkService`.
- **Sibling Sub-Module Dependencies**: **NONE**.
- **Authorized Same-DB Reads**: `MASTER_DB.platform_gyms`, `MASTER_DB.events_outbox`, `MASTER_DB.audit_logs`.

## 17. File Responsibility Map & Architecture Exceptions
- Every `.ts` file begins with `// RESPONSIBILITY:` and `// FLOW:` headers (Rules 76, 79).
- Zero Rule 75 exceptions required — all files remain strictly within ceilings (`write.repository.ts <= 200`).

## 18. ADR & Known Contract Gaps
- **ADR-001 (Truthful Delivery Queue)**: `POST /:id/deliveries/:recipientId` persists `'PENDING'` and emits `SUPERADMIN.BROADCAST.DELIVERY_REQUESTED` rather than faking `'DELIVERED'`; FE schema/hook/modal aligned to display `'QUEUED'` honestly (Rule 113).
- **Known Host Gap**: Global `ValidationExceptionFilter` currently passes through `body.message` rather than dynamically translating `body.messageKey` via `nestjs-i18n`; `messageKey` is attached on every exception for future host filter wiring.

## 19. Rule Compliance Checklist
- [x] `Rule 0A.2` / `0I`: Autonomous depth-1 sub-module, zero sibling imports, zero domain root business files
- [x] `Rule 0H`: `{submodule}-{artifact}/` folders and `{submodule}-backend-*.md` trio
- [x] `Rule 75`: All files within line ceilings
- [x] `Rule 80` / `115`: JSDoc & `@Column({ comment })` documentation
- [x] `Rule 89`: `BroadcastDomainModel` separates DB rows from wire DTOs
- [x] `Rule 94`: `PaginationQueryDto` + `buildPaginationMeta()` reused
- [x] `Rule 95`: DB enums extracted to `broadcasts-campaigns-constants/`
- [x] `Rule 103`: Durable PostgreSQL `Idempotency-Key` on all 4 mutation routes
- [x] `Rule 107`: Active `en` + `hi` `errors`/`messages` locale JSON files + `messageKey`
- [x] `Rule 113`: Truthful `PENDING` queueing (zero fake message delivery)
- [x] `Rule 117`: `?format=rag` local PII-free Markdown mapper

## 20. Standalone Run, Mock & Test Harness
- **Harness**: `broadcasts-campaigns-tests/harness/superadmin-broadcasts-campaigns.harness.ts` (`createBroadcastsTestHarness()`).
- **Seed**: `broadcasts-campaigns-tests/harness/communication-broadcasts-campaigns.seed.ts` (`seedCommunicationBroadcastsCampaigns(ds)`).
- **8-State Mock Catalog**: `broadcasts-campaigns-tests/fixtures/superadmin-broadcasts-campaigns.mock-scenarios.ts` (`success`, `empty`, `validationError`, `unauthorized`, `forbidden`, `notFound`, `conflict`, `serverError`).
- **Command**: `npx jest --runInBand src/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/`

## 21. Module Portability & Host Integration Guide
1. Copy `communication-broadcasts-campaigns/` into `src/backend-superadmin/superadmin-modules/superadmin-communication/`.
2. Import `CommunicationBroadcastsCampaignsModule` in `superadmin-communication.module.ts` (zero `exports`).
3. Register `1766477620000` and `1766478640000` in `src/database/master-runtime-migrations.registry.ts`, both entities in `src/database/master-entities.registry.ts`, 4 events in `src/core/event-registry.constants.ts`, and 7 routes in `src/core/config/endpoint-sla.registry.ts`.
4. Run `npm run locales:merge`, `npm run test:sql-parity`, and `npm run db:migrate`.

## 22. Deliverables & Version History
- All 10/10 source-portability checklist items satisfied inside this module boundary; host Python E2E (`backend-e2e/`), Selenium (`backend-selenium/`), and live Redis/relay workers remain deferred (`Rule 113`).

| Version | Date | Author | Changes |
| --- | --- | --- | --- |
| `1.0.0` | `2026-12-23` | Antigravity | Full Unit 15 implementation, additive migration `1766478640000`, truthful `PENDING` queueing, Rule 75/89/94/95/107/113 parity |
| `1.0.1` | `2026-12-28` | Antigravity | Added `ResponseInterceptor` JSON (no `statusCode`, preserves `meta`) + PII-free `?format=rag` contract test; live PG/Redis/relay remain `DEFERRED_TO_HOST_RUNTIME` |
