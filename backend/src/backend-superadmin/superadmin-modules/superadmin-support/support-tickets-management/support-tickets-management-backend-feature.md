---
module: support-tickets-management
role: superadmin
domain: superadmin-support
database: MASTER_DB
tables_owned:
  - platform_support_tickets
  - platform_support_ticket_messages
routes:
  - GET /api/v1/superadmin/tickets
  - GET /api/v1/superadmin/tickets/:id
  - PATCH /api/v1/superadmin/tickets/:id
  - POST /api/v1/superadmin/tickets/:id/reply
  - POST /api/v1/superadmin/tickets/:id/close
  - POST /api/v1/superadmin/tickets/:id/assign
events:
  - SUPERADMIN.SUPPORT_TICKET.UPDATED
  - SUPERADMIN.SUPPORT_TICKET.REPLIED
  - SUPERADMIN.SUPPORT_TICKET.ASSIGNED
  - SUPERADMIN.SUPPORT_TICKET.CLOSED
exports: []
status: IMPLEMENTED_AND_PG19_VERIFIED
version: 1.0.0
---

# support-tickets-management — Backend Feature Specification

## 1. Purpose
Manages Superadmin support ticket inbox, pagination, detail conversation threads, replies/internal notes, assignments, and ticket closure.

## 2. Boundary & Ownership
Strict 1:1 owner for FE `support_tickets_management` inside `SuperadminSupportModule` (`1/1`, zero `exports:`).

## 3. Endpoints
- `GET /api/v1/superadmin/tickets` (paginated, wildcard-safe `search`, `status`, `priority`, `?format=rag`)
- `GET /api/v1/superadmin/tickets/:id` (includes `messages[]`, `?format=rag`)
- `PATCH /api/v1/superadmin/tickets/:id` (`@Idempotent()`)
- `POST /api/v1/superadmin/tickets/:id/reply` (`@Idempotent()`, persists child message row)
- `POST /api/v1/superadmin/tickets/:id/close` (`@Idempotent()`, computes elapsed minutes)
- `POST /api/v1/superadmin/tickets/:id/assign` (`@Idempotent()`, real `users` lookup)

## 4. Database Schema
Reuses applied `1766478100000` plus forward additive `1766479000000` (`NORMAL`/`CRITICAL` priorities, SLA/reporter/attachments columns, immutable child table `platform_support_ticket_messages`).

## 5. Cross-Table Reads
Read-only `INNER JOIN platform_gyms` (`gym_name`) and `LEFT JOIN users` (`email`/`full_name` for assignee lookup). Downstream read-only consumers: Units 08 & 19.

## 6. Enum Parity
All `6` priorities (`LOW|NORMAL|MEDIUM|HIGH|URGENT|CRITICAL`), `5` statuses (`OPEN|IN_PROGRESS|WAITING|RESOLVED|CLOSED`), and `5` message sender roles match FE Zod schemas 1:1.

## 7. Security & RBAC
`@Roles(UserRole.SUPERADMIN)`, `@ApiBearerAuth('jwt')`, `@CurrentUser()` explicit `401` checks across all `6` routes.

## 8. Validation
Strict `ValidationPipe` DTOs (`PaginationQueryDto` base, `ParseUUIDPipe`, max lengths).

## 9. Search Safety
`escapeTicketLikePattern()` with `ESCAPE '\\'` on `gym_name`, `subject`, and `id::text`.

## 10. Transactions & Concurrency
`UnitOfWorkService.execute()` + `SELECT ... FOR UPDATE` + atomic child message, outbox, and audit inserts.

## 11. Idempotency
All `4` mutations enforce `IdempotencyService.executeOnce()` with `PLATFORM_SCOPED`, `X-Cache: IDEMPOTENCY_HIT`, and `409` on payload mismatch.

## 12. Events & Outbox
`SUPERADMIN.SUPPORT_TICKET.{UPDATED,REPLIED,ASSIGNED,CLOSED}` registered in `EVENT_REGISTRY.SUPERADMIN`.

## 13. Audit Trail
Immutable `audit_logs` records `ip_address` with zero raw message bodies or emails.

## 14. RAG Support (Rule 117)
Strips reporter/assignee emails and message bodies; escapes Markdown pipes/newlines.

## 15. Error Handling & Localization
Typed exceptions with 3-part `errorCode` and `messageKey`; split `en`/`hi` locales merged into `dist/locales/{en,hi}.json`.

## 16. Rate Limiting & SLA
All `6` routes registered in `endpoint-sla.registry.ts` (`TIER_2_STANDARD_CRUD`, `200ms`) with `@RateLimitTier`.

## 17. OpenAPI / Swagger
`@ApiTags`, `@ApiBearerAuth`, `@ApiHeader('Idempotency-Key')`, `@ApiOperation`, `@ApiResponse`.

## 18. Mocks, Harness & Seed
8-state mock catalog, standalone NestJS harness, deterministic idempotent `seedSupportTicketsPg`.

## 19. Unit & Contract Tests
Offline unit spec (`pagination`, `escape`, `RAG PII strip`, `reply`, `404`) and contract spec (`zero exports`, `401` across all `6` routes).

## 20. Live Verification
Disposable PG 19 script verifies `37` migrations, `down/up`, empty DB, seed idempotency, `CRITICAL`/`NORMAL` inserts, wildcard `100%` escape, `reply` child message persistence + `first_response_at`, `assign` real user lookup + missing `404`, `close` resolution minutes, replay/mismatch `409`, and `4` outbox/audit rows.

## 21. Core Slots (`6/7`)
`MasterDataSourceProvider`, `UnitOfWorkService`, `IdempotencyService`, `TenantContextService`, `AuditLogEntity`, `EventsOutboxEntity`.

## 22. Known Deferred Items
Live Redis (`6379` closed), outbound email/push relay workers for ticket replies (Wave 2D), `nestjs-i18n` global filter lookup, live NestJS/Next.js HTTP servers, browser/axe/CWV & Python E2E.
- `1.0.1` (2026-12-28): Unit 28 re-audit fixed `SuperadminSupportTicketsQueryController.listTickets` returning `{ items, meta }` instead of `{ data: items, meta }` (which broke `ResponseInterceptor` JSON envelope & `?format=rag` array unwrapping against FE `SupportTicket[]`), and added `ResponseInterceptor` JSON + `meta` + PII-free `?format=rag` contract test.
