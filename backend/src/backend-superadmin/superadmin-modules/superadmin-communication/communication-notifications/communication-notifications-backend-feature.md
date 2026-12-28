---
feature: 'superadmin-communication-notifications'
owner_role: 'superadmin'
module_version: '1.0.0'
api_contract_source: 'communication-notifications-backend-contract.md'
last_verified_date: '2026-12-23'
last_verified_commit: 'HEAD'
documentation_status: 'COMPLETE'
portability_score: '10/10'
---

# Superadmin Communication Notifications — Backend Feature Map

## 1. Scope and Non-Scope

- **In-Scope**:
  - Owns per-user platform notification inbox (`GET /api/v1/superadmin/messaging/notifications`) strictly scoped to `actor.userId` with optional `type`, `unreadOnly`, pagination, and PII-free `?format=rag`.
  - Owns idempotent mark-all-read (`PATCH /api/v1/superadmin/messaging/notifications/read-all`) declared before `:id/read`.
  - Owns idempotent mark-one-read (`PATCH /api/v1/superadmin/messaging/notifications/:id/read`) with cross-user `404` isolation and durable outbox/audit events.
- **Non-Scope / Delegated**:
  - Auth, JWT guards, request context, and envelope wrapping delegated to host `@/core/*`.
  - Live WebSocket / Redis Pub/Sub push gateway belongs to host runtime (`DEFERRED_TO_HOST_RUNTIME`; Redis is off locally).
  - Sibling broadcast campaigns (`communication-broadcasts-campaigns`) and direct tenant messaging (`communication-messaging-center`) remain autonomous.

## 2. Sub-Module Directory & Component Inventory

| Directory / File                                                                   | Type              | Responsibility                                                               |
| ---------------------------------------------------------------------------------- | ----------------- | ---------------------------------------------------------------------------- |
| `communication-notifications.module.ts`                                            | NestJS Module     | Registers controllers & providers (zero `exports`)                           |
| `notifications-controllers/superadmin-notifications-{query,command}.controller.ts` | Controllers       | CQRS read/write endpoints under `/api/v1/superadmin/messaging/notifications` |
| `notifications-services/superadmin-notifications-{query,orchestrator}.service.ts`  | Services          | `buildPaginationMeta()` + `IdempotencyService` + `UnitOfWork`                |
| `notifications-repositories/platform-notification.entity.ts`                       | TypeORM Entity    | `MASTER_DB.platform_notifications` schema (`@Column({ comment })`)           |
| `notifications-repositories/superadmin-notifications-{read,write}.repository.ts`   | Repositories      | Per-user parameterized reads & `FOR UPDATE` read-state writes                |
| `notifications-repositories/superadmin-notifications-audit.utils.ts`               | Helper            | Shared PII-free SELECT + outbox/audit writer (`gym_id = NULL`)               |
| `notifications-dto/superadmin-notifications-list-query.dto.ts`                     | DTO               | Extends `PaginationQueryDto` with `type` and `unreadOnly`                    |
| `notifications-domain/superadmin-notifications.domain.ts`                          | Domain Rules      | Severity normalization, UTC timestamp parsing, `isNotificationRead`          |
| `notifications-mappers/superadmin-notifications{,-rag}.mapper.ts`                  | Mappers           | Row→Domain→Wire + PII-free `?format=rag` markdown                            |
| `notifications-constants/superadmin-notifications.{constants,enums}.ts`            | Constants & Enums | Error codes, events, limits, `PlatformNotificationType` enum (Rule 95)       |
| `notifications-exceptions/superadmin-notifications.exceptions.ts`                  | Exceptions        | Typed `HttpException` with `messageKey` (Rules 6, 107)                       |
| `notifications-locales/{en,hi}/superadmin-notifications-{errors,messages}.json`    | Locales           | Active `en` + `hi` namespaced JSON files                                     |
| `notifications-migrations/1766477740000-*.ts`, `1766478760000-*.ts`                | Migrations        | Table creation + additive `type` enum column and index                       |
| `notifications-tests/`                                                             | Tests             | Unit, contract, 8-state fixtures, harness, idempotent seed                   |

## 3. Controller & Endpoint Inventory

| Controller                                       | Method  | Path                                                  | Purpose                                            | Status Codes                 | Auth Guards                              |
| ------------------------------------------------ | ------- | ----------------------------------------------------- | -------------------------------------------------- | ---------------------------- | ---------------------------------------- |
| `superadmin-notifications-query.controller.ts`   | `GET`   | `/api/v1/superadmin/messaging/notifications`          | List actor-scoped notifications (`?format=rag`)    | 200, 400, 401, 403           | `JwtAuthGuard`, `RolesGuard(SUPERADMIN)` |
| `superadmin-notifications-command.controller.ts` | `PATCH` | `/api/v1/superadmin/messaging/notifications/read-all` | Static route: mark all unread read (`@Idempotent`) | 200, 400, 401, 403, 409      | `JwtAuthGuard`, `RolesGuard(SUPERADMIN)` |
| `superadmin-notifications-command.controller.ts` | `PATCH` | `/api/v1/superadmin/messaging/notifications/:id/read` | Mark one owned notification read (`@Idempotent`)   | 200, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(SUPERADMIN)` |

## 4. Frozen API Contract

- `GET /superadmin/messaging/notifications`: `ApiSuccess<NotificationWireItem[]>` + `meta: PaginationMeta` (never exposes `user_id`).
- `PATCH /superadmin/messaging/notifications/read-all`: Requires `Idempotency-Key` UUIDv4 → `200` `ApiSuccess<NotificationWireItem[]>`.
- `PATCH /superadmin/messaging/notifications/:id/read`: Requires `Idempotency-Key` UUIDv4 + UUID `:id` → `200` `ApiSuccess<NotificationWireItem>` (`404` on cross-user/missing/deleted).

## 5. UI-Required Fields Mapping (Rule 82A Parity)

- **Notification Card**: `id`, `title`, `body`, `type` (`INFO|WARNING|CRITICAL`), `read` (`boolean`), `createdAt` (ISO-8601 UTC).
- **Unread Badge / Header Action**: derived client-side from `notifications.filter(n => !n.read).length`.

## 6. Query & Mutation Flow / Key Sequences

1. `GET /notifications` validates `SuperadminNotificationsListQueryDto`, counts & queries strictly `WHERE "user_id" = $1 AND "deleted_at" IS NULL`, orders `created_at DESC, id DESC`, wraps via `buildPaginationMeta()`.
2. `PATCH /notifications/read-all` executes `IdempotencyService.executeOnce()` → `UnitOfWork` → bulk `UPDATE ... WHERE user_id = $1 AND deleted_at IS NULL AND read_at IS NULL RETURNING id` → writes `SUPERADMIN.NOTIFICATION.READ_ALL` + `audit_logs` only if `updatedIds.length > 0` → returns bounded refreshed inbox list.
3. `PATCH /notifications/:id/read` executes `IdempotencyService.executeOnce()` → `UnitOfWork` → `SELECT ... WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL FOR UPDATE` → throws `404` if absent/cross-user → updates `read_at` & emits `SUPERADMIN.NOTIFICATION.READ` + `audit_logs` only on unread→read transition.

## 7. Permissions, RBAC & Tenant Isolation Rules

| Endpoint        | Required Role         | Database Scope                                                                      |
| --------------- | --------------------- | ----------------------------------------------------------------------------------- |
| All 3 endpoints | `UserRole.SUPERADMIN` | `PLATFORM_SCOPED` (`MASTER_DB` only, strict `user_id = actor.userId` row ownership) |

## 8. Data and State Architecture

- Owned table: `MASTER_DB.platform_notifications` (`PK_platform_notifications`, `FK_plat_notif_users_user_id`, `IDX_plat_notif_user_read`, `IDX_plat_notif_user_created`).
- Soft-delete policy: `deleted_at IS NULL` enforced on every read and write query (`Rule 29`).

## 9. Repository Layer & Query Methods

- Split `read` / `write` repositories + `audit.utils.ts`.
- 100% parameterized SQL with explicit enum casts (`Rule 92`).

## 10. Caching Strategy & Redis Key Registry

- Read-through `GET` caching disabled (`NOT_APPLICABLE`); Redis Pub/Sub / WebSocket live push deferred to host runtime (`DEFERRED_TO_HOST_RUNTIME`).

## 11. Event Emitter & Consumer Registry

- Emitted events: `SUPERADMIN.NOTIFICATION.READ`, `SUPERADMIN.NOTIFICATION.READ_ALL` (`events_outbox`, `gym_id = NULL`).
- Consumed events: None.

## 12. Background Jobs & Distributed Queue Tasks

- Live WebSocket fan-out worker deferred to host runtime; zero local `@Cron()`.

## 13. Concurrency, Locks & Idempotency Rules

- Durable PostgreSQL `Idempotency-Key` UUIDv4 replay + `409` payload mismatch on both `PATCH` routes (`Rule 103`).
- `SELECT ... FOR UPDATE` row lock protects concurrent `markRead` transitions; already-read rows keep their original `read_at`.

## 14. Error & Exception Registry

| Exception Class                                  | Error Code                          | HTTP Status               | `messageKey`                           |
| ------------------------------------------------ | ----------------------------------- | ------------------------- | -------------------------------------- |
| `SuperadminNotificationUnauthenticatedException` | `NOTIFICATION.AUTH.UNAUTHENTICATED` | `HttpStatus.UNAUTHORIZED` | `errors.notifications.unauthenticated` |
| `SuperadminNotificationNotFoundException`        | `NOTIFICATION.RECORD.NOT_FOUND`     | `HttpStatus.NOT_FOUND`    | `errors.notifications.notFound`        |
| `SuperadminNotificationInvalidPayloadException`  | `NOTIFICATION.PAYLOAD.INVALID`      | `HttpStatus.BAD_REQUEST`  | `errors.notifications.invalidPayload`  |
| `SuperadminNotificationConflictException`        | `NOTIFICATION.RECORD.CONFLICT`      | `HttpStatus.CONFLICT`     | `errors.notifications.conflict`        |

## 15. Security, PII & Audit Logging Requirements

- `user_id` is NEVER selected or returned in API JSON or `?format=rag` responses (`Rule 35`).
- Cross-user notification IDs return `404` indistinguishable from missing/deleted IDs (zero existence oracle).
- `audit_logs` stores only `{ notificationId, type, read, readAt }` or `{ updatedCount, notificationIds, readAt }` — never raw alert `title`/`body` (`Rule 30`).

## 16. Approved External & Infrastructure Dependencies

- Core slots (`6/7`): `ApiResponse`, `TenantContext`, `RolesGuard`, `RateLimitGuard`, `IdempotencyService`, `UnitOfWorkService`.
- Sibling dependencies: **NONE**.
- Same-DB references: `MASTER_DB.users` (FK target only), `events_outbox`, `audit_logs`.

## 17. File Responsibility Map & Architecture Exceptions

- Every `.ts` file starts with `// RESPONSIBILITY:` + `// FLOW:` (`Rules 76, 79`). Zero Rule 75 exceptions required.

## 18. ADR & Known Contract Gaps

- **ADR-001 (Forward Additive `type` Column)**: Added `1766478760000` (`plat_notif_type_enum`) instead of rewriting applied `1766477740000`.
- **ADR-002 (Static Route Ordering)**: `PATCH read-all` is declared before `PATCH :id/read` in `SuperadminNotificationsCommandController` and verified by unit reflection test.
- **Host Gap**: Global `ValidationExceptionFilter` passes `body.message` rather than translating `body.messageKey` via `nestjs-i18n` yet; live Redis/WebSocket socket gateway is deferred to host runtime.

## 19. Rule Compliance Checklist

- [x] `Rule 0A.2` / `0I` / `0H`: Autonomous depth-1 sub-module, zero sibling imports, canonical doc trio
- [x] `Rule 75`: All files within line caps
- [x] `Rule 80` / `115`: Full JSDoc + `@Column({ comment })`
- [x] `Rule 89`: `NotificationDomainModel` separation
- [x] `Rule 94`: `PaginationQueryDto` + `buildPaginationMeta()`
- [x] `Rule 95`: Enum extracted to constants + additive migration
- [x] `Rule 103`: Durable PG `Idempotency-Key` on both `PATCH` routes
- [x] `Rule 107`: Active `en`/`hi` `errors`+`messages` locales + `messageKey`
- [x] `Rule 111`: Strict `actor.userId` isolation & soft-delete filtering
- [x] `Rule 117`: PII-free `?format=rag` markdown

## 20. Standalone Run, Mock & Test Harness

- Harness: `notifications-tests/harness/superadmin-notifications.harness.ts`.
- Seed: `notifications-tests/harness/communication-notifications.seed.ts`.
- 8-state catalog: `notifications-tests/fixtures/superadmin-notifications.mock-scenarios.ts`.
- Command: `npx jest --runInBand src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/`

## 21. Module Portability & Host Integration Guide

1. Copy `communication-notifications/` under `superadmin-communication/`.
2. Mount `CommunicationNotificationsModule` in `superadmin-communication.module.ts` (zero `exports`).
3. Register `1766477740000` + `1766478760000` in `master-runtime-migrations.registry.ts`, `PlatformNotificationEntity` in `master-entities.registry.ts`, `NOTIFICATION_READ` & `NOTIFICATION_READ_ALL` in `event-registry.constants.ts`, and `3` routes in `endpoint-sla.registry.ts`.

## 22. Deliverables & Version History

| Version | Date         | Author      | Changes                                                                                                                                         |
| ------- | ------------ | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `1.0.0` | `2026-12-23` | Antigravity | Full Unit 17 implementation, additive migration `1766478760000`, strict cross-user `404` isolation, static `read-all` ordering, FE i18n cleanup |
| `1.0.1` | `2026-12-28` | Antigravity | Added `ResponseInterceptor` JSON (no `statusCode`, preserves `meta`) + PII-free `?format=rag` contract test; live PG/Redis/WS remain `DEFERRED_TO_HOST_RUNTIME` |
