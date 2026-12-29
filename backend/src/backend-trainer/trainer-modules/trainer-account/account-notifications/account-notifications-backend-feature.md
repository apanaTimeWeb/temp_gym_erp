---
feature: trainer-account-notifications
owner_role: trainer
module_version: "1.0.0"
api_contract_source: frontend/src/app/frontend_trainer/trainer_account/account_notifications/config/trainer_account_notifications.url_config.ts
last_verified_date: "2026-12-29"
last_verified_commit: working-tree
documentation_status: VERIFIED_SOURCE_RUNTIME_DEFERRED
portability_score: "13/14 (live PG/Redis deferred)"
---

# Trainer Account Notifications — Backend Feature Specification

## 1. Scope & Non-Scope
This autonomous sub-module owns the authenticated trainer's paginated notification inbox and read-state mutations strictly on `TENANT_DB.notifications`. It enforces strict JWT tenant/branch/recipient isolation, canonical `PaginationMeta`, durable `Idempotency-Key` replay, atomic `events_outbox` emission, redacted `audit_logs`, and local `?format=rag` Markdown projections.
- **In Scope:** `GET /api/v1/trainer/notifications`, `PATCH /api/v1/trainer/trainer_notifications/read-all`, `PATCH /api/v1/trainer/trainer_notifications/:id/read`, EN/HI locales, 8-state mocks, standalone harness/seed, and unit/contract tests.
- **Non-Scope:** Notification creation/fan-out (`admin-communication` / host outbox relay), Socket.IO server gateway (`src/infrastructure/`), notification preferences (`PREFERENCES` removed from FE url_config), and frontend/E2E/Selenium edits.
- **Zero Duplicate DDL:** Reuses `admin-communication` `TENANT_DB.notifications` table without competing entities or migrations.

## 2. Sub-Module Directory & Component Inventory
- `account-notifications.module.ts` — Autonomous Tier-4 NestJS module (no `.forRoot()`).
- `AI_REPAIR_SCOPE.md` — Repair boundary, 4/7 core slots, verification commands.
- `contracts/` — `core-contracts.stub.ts`, `required-core-contracts.json`.
- `notifications-constants/` — `trainer-account-notifications.constants.ts`.
- `notifications-controllers/` — `-query.controller.ts`, `-command.controller.ts`.
- `notifications-domain/` — `trainer-account-notifications.domain.ts` (zero ORM imports).
- `notifications-dto/` — `-query.dto.ts`, `-response.dto.ts`.
- `notifications-exceptions/` — `trainer-account-notifications.exceptions.ts`.
- `notifications-locales/{en,hi}/` — errors & messages JSON bundles.
- `notifications-mappers/` — `.mapper.ts`, `-rag.mapper.ts`.
- `notifications-repositories/` — `-read.repository.ts`, `-write.repository.ts`.
- `notifications-services/` — `-query.service.ts`, `-orchestrator.service.ts`.
- `notifications-tests/{fixtures,harness,unit,integration}/` — 8-state catalog, seed, harness, service & contract specs.
- `notifications-types/` — `trainer-account-notifications.types.ts`.

## 3. Controller & Endpoint Inventory
| Method | Full Route | Controller | Guards | Rate Limit | SLA |
|---|---|---|---|---|---|
| `GET` | `/api/v1/trainer/notifications` | `TrainerAccountNotificationsQueryController.listNotifications` | `@Roles(UserRole.TRAINER)` | `AUTHENTICATED_READ` | T2 `<200ms` |
| `PATCH` | `/api/v1/trainer/trainer_notifications/read-all` | `TrainerAccountNotificationsCommandController.markAllRead` | `@Roles(UserRole.TRAINER)` + `@Idempotent()` | `AUTHENTICATED_WRITE` | T2 `<200ms` |
| `PATCH` | `/api/v1/trainer/trainer_notifications/:id/read` | `TrainerAccountNotificationsCommandController.markRead` | `@Roles(UserRole.TRAINER)` + `@Idempotent()` | `AUTHENTICATED_WRITE` | T2 `<200ms` |

## 4. Frozen API Contract
See [account-notifications-backend-contract.md](./account-notifications-backend-contract.md). Static route `read-all` is registered before dynamic `:id/read`.

## 5. UI-Required Fields Mapping (`Rule 82A`)
| Field | Source | Notes |
|---|---|---|
| `id` | `notifications.id` | UUID |
| `text` | `title` + `body` | Formatted cleanly without duplication |
| `time` | `notifications.created_at` | Canonical UTC ISO-8601 string (Rule 71) |
| `unread` | `read_at IS NULL` | Boolean |
| `type` | Constant `'SYSTEM'` | `CONTRACT_MISSING`: table has no `type` column |
| `metadata` | `{ severity }` | Real DB column (`INFO|WARNING|CRITICAL`) |
| `meta` | `buildPaginationMeta()` | `{ total, page, limit, totalPages, hasNextPage, hasPrevPage }` |

## 6. Query & Mutation Flow / Key Sequences
- **Query:** `QueryController` -> `QueryService` sanitizes `search` via `sanitizePlainText()` -> `ReadRepository` parameterized count + page query on `TENANT_DB.notifications` -> `Mapper` -> `ResponseInterceptor` (JSON w/ `meta` or `?format=rag` Markdown).
- **Mark Read / Read All:** `CommandController` -> `Orchestrator` -> `IdempotencyService.executeOnce(TENANT_DB)` -> `UnitOfWork(TENANT_DB)` -> `WriteRepository` (`FOR UPDATE`, `COALESCE("read_at", now())`, `events_outbox` + `audit_logs`) -> `ApiSuccess` (`X-Cache: IDEMPOTENCY_HIT` on replay).

## 7. Permissions, RBAC & Tenant Isolation
- `@Roles(UserRole.TRAINER)` on both controllers (Rule 83).
- `gymId`, optional `branchId` sourced strictly from `TenantContextService` (JWT).
- `recipientUserId` sourced strictly from `@CurrentUser().userId`.
- All reads/updates bind `gym_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid OR branch_id IS NULL) AND recipient_user_id = $3::uuid AND deleted_at IS NULL`.

## 8. Data & State Architecture
- **Owned Tables:** None (zero duplicate DDL).
- **Authorized `TENANT_DB` Tables:** `notifications` (owner: `admin-communication/communication-notifications-center`, migrations `1766479440000` + `1766481900000`), `events_outbox`, `audit_logs`, `idempotency_keys`.

## 9. Repository Layer & Query Methods
Concern-split (Rule 7):
- `TrainerAccountNotificationsReadRepository`: `findNotifications` (escapes PostgreSQL `LIKE`/`ILIKE` wildcards `\`, `%`, `_` with `ESCAPE '\\'`).
- `TrainerAccountNotificationsWriteRepository`: `lockByIdForRecipient`, `markReadIfUnread`, `markAllUnreadRead`, `recordEventAndAudit`.
All SQL parameterized (`$1`..`$n`), quoted identifiers, `extractReturningRows()` normalized (Rule 70).

## 10. Caching Strategy & Redis Key Registry
- No read-through `GET` cache (`X-Cache` unused on `GET`).
- Mutations emit `X-Cache: IDEMPOTENCY_HIT` on durable PG `idempotency_keys` replay.

## 11. Event Emitter & Consumer Registry
- **Emitted:** `TRAINER_NOTIFICATIONS.NOTIFICATION.READ`, `TRAINER_NOTIFICATIONS.NOTIFICATION.READ_ALL` (registered in `src/core/event-registry.constants.ts`).
- **Consumed:** None.

## 12. Background Jobs & Distributed Queue Tasks
- None (`NOT_APPLICABLE` — outbox relay and Socket.IO fan-out are host-owned).

## 13. Concurrency, Locks & Idempotency Rules
- `@Idempotent()` UUIDv4 header backed by `TENANT_DB.idempotency_keys`.
- `markRead` locks row `FOR UPDATE`, preserves existing `read_at` via `COALESCE`, and emits event/audit strictly on `unread -> read` transition.
- `markAllRead` updates only `read_at IS NULL AND deleted_at IS NULL` and emits event/audit when `updatedCount > 0`.

## 14. Error & Exception Registry
| Exception | HTTP Status | `errorCode` | Trigger |
|---|---|---|---|
| `TrainerAccountNotificationsUnauthenticatedException` | `HttpStatus.UNAUTHORIZED` | `TRAINER_NOTIFICATIONS.AUTH.REQUIRED` | Missing actor |
| `TrainerAccountNotificationsNotFoundException` | `HttpStatus.NOT_FOUND` | `TRAINER_NOTIFICATIONS.ITEM.NOT_FOUND` | Missing or cross-user/tenant notification ID |

## 15. Security, PII & Audit Logging
- Search text stripped of HTML/control chars (`sanitizePlainText`).
- `audit_logs` records only `{ unread: true/false }` or `{ unreadCount }` (no raw message content or PII).
- `?format=rag` emits safe Markdown summary without internal secrets.

## 16. Approved External & Infra Dependencies
- **Core slots (`4/7`):** `TenantDataSourceManagerService`, `TenantContextService`, `UnitOfWorkService`, `IdempotencyService`.
- **Sibling dependencies:** `NONE`.
- **Third-party packages:** Zero new dependencies added.

## 17. File Responsibility Map & Exceptions
All files strictly under Rule 75 ceilings (no `ARCHITECTURE-EXCEPTION` required).

## 18. ADR & Known Contract Gaps
1. **No `type`, `action_url`, `related_entity_*`, or `metadata` columns on `TENANT_DB.notifications` (`CONTRACT_MISSING`):** Mapper emits `type: 'SYSTEM'` and `metadata: { severity }`. Filtering by `MEMBER|WORKOUT|ATTENDANCE` returns empty `{ notifications: [], total: 0 }` honestly.
2. **Mixed FE route prefixes (`VERIFIED`):** FE `url_config.ts` uses `/api/v1/trainer/notifications` for `GET` and `/api/v1/trainer/trainer_notifications/*` for `PATCH`; BE matches both paths verbatim 1:1.
3. **WS path (`NOT_HTTP`):** `/trainer/trainer_notifications/ws` is a Socket.IO client registry key attaching to the host shared Socket.IO adapter (`Rule 104`/`111`), not a REST controller route.
4. **Canonical `/api/v1` parity (`VERIFIED`):** FE `url_config.ts` REST paths now carry `/api/v1` matching `backend/src/main.ts` and `frontend/next.config.ts` rewrites (Rule 26).

## 19. Rule Compliance Checklist
Complies with Rules `0A.1`, `0A.2`, `0E`, `0F`, `0G`, `0G-B`, `0H`, `0I`, `1–7`, `8A.1`, `8B`, `8C`, `9`, `10`, `12`, `14`, `15`, `17`, `18`, `19`, `26`, `28`, `29`, `30`, `36`, `37`, `38`, `39A`, `39B`, `41`, `44`, `46`, `48`, `49`, `50`, `56`, `57`, `62`, `64`, `69`, `70`, `71`, `75`, `76`, `78`, `79`, `80`, `82`, `82A`, `83`, `84`, `85`, `86`, `87`, `88`, `89`, `92`, `94`, `95`, `101`, `103`, `107`, `111`, `115`, `116`, `117`. Live PG/Redis runtime checks `DEFERRED_TO_HOST_RUNTIME`.

## 20. Standalone Run, Mock & Test Harness
- Harness: `notifications-tests/harness/account-notifications.harness.ts`
- Seed: `notifications-tests/harness/account-notifications.seed.ts`
- 8-state catalog: `notifications-tests/fixtures/trainer-account-notifications-mock-scenarios.ts`
- Run: `npx jest "src/backend-trainer/trainer-modules/trainer-account/account-notifications"`

## 21. Module Portability & 4-Step Host Integration Guide
1. Copy `account-notifications/` into `src/backend-{role}/{role}-modules/{role}-{domain}/`.
2. Ensure 4 core providers in `contracts/required-core-contracts.json` are globally exported.
3. Add `TRAINER_NOTIFICATIONS.NOTIFICATION.{READ,READ_ALL}` to `src/core/event-registry.constants.ts`.
4. Import `AccountNotificationsModule` in `TrainerAccountModule`.

## 22. Deliverables & Version History
- `1.0.1` (`2026-12-29`): Extended `PaginationQueryDto` (Rule 94), escaped `ILIKE` wildcards (`ESCAPE '\\'`, Rule 92), converted HI locale bundles to Devanagari (Rule 107), and aligned FE `/api/v1` + server-side filter integration (`Rule 26`/`67`). No Selenium/E2E edits; live PG/Redis runtime `DEFERRED_TO_HOST_RUNTIME`.
- `1.0.0` (`2026-12-28`): Initial full implementation & verification.
