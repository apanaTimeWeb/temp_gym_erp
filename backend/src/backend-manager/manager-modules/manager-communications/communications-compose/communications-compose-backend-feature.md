---
role: manager
domain: manager-communications
submodule: communications-compose
api_prefix: /api/v1/manager/communications
owned_tables:
  - TENANT_DB.manager_campaigns
read_only_tables:
  - TENANT_DB.members
  - TENANT_DB.member_subscriptions
  - TENANT_DB.tenant_settings
core_slots_used: 5
core_slots_budget: 7
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Communications Compose — Backend Feature Specification

## 1. Purpose & Bounded Context
Autonomous `manager-communications` leaf owning audience segment recipient queries and outbound manager campaign queuing (`TENANT_DB.manager_campaigns`).

## 2. Role & 1:1 Frontend Ownership
Mirrors `frontend_manager/manager_communications/communications_compose/` 1:1 across both endpoints without coupling to `communications-automations`, `communications-churn-recovery`, or `admin-communication`.

## 3. Registered Endpoints
- `GET /api/v1/manager/communications/segments/:segment` (`?page`, `?limit`, `?format=rag`)
- `POST /api/v1/manager/communications/campaigns` (`Idempotency-Key` UUIDv4 mandatory)

## 4. Owned Tables & Migrations
- `TENANT_DB.manager_campaigns` (`ManagerCampaignEntity`)
- Migration: `1766483400000-ManagerCommCompose-CreateManagerCampaignsTable.ts` (`ADDITIVE / REVERSIBLE`, registry index 87)

## 5. Read-Only Same-DB Joins
Authorized read joins scoped by `gym_id`, `branch_id`, and `deleted_at IS NULL` across `members` and `member_subscriptions` (`tenant_settings` by `gym_id`).

## 6. Domain Rules & Honest Status Semantics
- Recomputes `recipientCount` authoritatively from DB for all non-`custom` segments (never trusts spoofed client counts).
- Uses tenant IANA `business_timezone` from `tenant_settings` (fallback `Asia/Kolkata`) for `expiring_7_days` / `expiring_30_days` windows (never PG `CURRENT_DATE`).
- Queues campaigns honestly as `SCHEDULED` (`sentCount: 0`, `deliveredCount: 0`, `failedCount: 0`) — zero fake provider delivery receipts.

## 7. Authentication & RBAC
JWT auth + `@Roles(UserRole.MANAGER)` on both controllers. Unauthenticated requests throw `401 COMM.COMPOSE.UNAUTHENTICATED`.

## 8. Multi-Tenancy Isolation
Physical DB-per-tenant routing + logical `(gym_id, branch_id, deleted_at IS NULL)` predicates on every query, count, and insert.

## 9. Validation & Sanitization
`ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`), HTML/control-char stripping via `sanitizePlainText`, strict segment allowlist, email subject required check, and `limit` cap (`100`).

## 10. Idempotency & Transactions (Rule 103)
`POST /campaigns` uses `IdempotencyService.executeOnce()` with durable PG `idempotency_keys` (`409` on payload mismatch, `X-Cache: IDEMPOTENCY_HIT` on replay) wrapping `UnitOfWorkService.execute()`.

## 11. Outbox Events & Audit Logging
Atomically writes `COMM.CAMPAIGN.QUEUED` to `events_outbox` and redacted `audit_logs` entry (omits raw message text and contact PII).

## 12. Caching & Invalidation
Tenant+branch-scoped Redis cache (`manager-comm-compose`), TTL `60s` for segment recipient reads.

## 13. Minor-Unit Money & Formatting (Rule 109)
`pendingAmount` and `pendingAmountMinor` emit exact integer minor units from `members.cached_due_minor` alongside ISO-4217 `currency`. Zero float math.

## 14. RAG Markdown Support (Rule 117)
`GET /segments/:segment?format=rag` returns `text/markdown; charset=utf-8` with `maskPhone()` and `maskEmail()` PII redaction.

## 15. Error Handling & i18n
Typed `ComposeDomainException` subclasses with `DOMAIN.ENTITY.REASON` codes and co-located EN/HI JSON files (`compose-locales/{en,hi}/`).

## 16. Known Conflicts & Contract Gaps
- `CONTRACT_MISSING`: For `segment: 'custom'`, frontend `sendCampaignRequestSchema` sends only `recipientCount` without `memberIds[]`; backend stores client count until recipient selection IDs are added to the contract.
- `SOURCE_CONFLICT`: No live WhatsApp/SMTP adapter exists in workspace; campaigns persist honestly as `status: 'scheduled'` (`sentCount: 0, deliveredCount: 0`).
- **Rule 39A Ownership Split:** Uses dedicated `TENANT_DB.manager_campaigns` instead of writing directly to `admin-communication`'s `campaigns` / `campaign_recipients` tables.

## 17. File Size & Architecture Exceptions
Zero Rule 75 exceptions. All 19 executable TS files stay strictly under configured line limits.

## 18. Rule 0I 5-Gate Matrix
1. FE route/tab: YES (`communications_compose`)
2. Entity/lifecycle: YES (`manager_campaigns` + segment resolution lifecycle)
3. Source file count: `19` executable TS files (`5-20` Goldilocks target)
4. Standalone tests: YES (unit + contract specs, harness, seed, 8-state catalog)
5. DI/sibling isolation: YES (`0` sibling imports, `0` `.forRoot()`)

## 19. Test Coverage Summary
Jest unit & contract suites verify minor-unit anti-100x parity, civil date rollover, RAG PII masking, invalid segment 400, email subject 400, DB authoritative recipient count overriding spoofed client count, honest `SCHEDULED` status, message redaction in outbox/audit, 8-state catalog, RBAC metadata, `limit` cap, and HTML sanitization.

## 20. Security & Privacy Controls
Parameterized SQL only. No raw message bodies or contact PII in logs/outbox/audit/RAG. Logical `sent_by_id` actor UUID without cross-DB FK (Rule 39B).

## 21. Runtime Verification Status (Rule 113)
`SOURCE_COMPLETE_LOCAL_TREE_VERIFIED`. Live PostgreSQL migration execution (`1766483400000`), `information_schema` diff, and Redis concurrency race checks are `DEFERRED_TO_HOST_RUNTIME`.

## 22. Version History
- `2026-12-26`: Initial autonomous implementation mirroring `frontend_manager/manager_communications/communications_compose` 1:1.
