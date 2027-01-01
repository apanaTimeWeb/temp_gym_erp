---
role: manager
domain: manager-communications
submodule: communications-churn-recovery
api_prefix: /api/v1/manager/communications
owned_tables:
  - TENANT_DB.win_back_outreach
read_only_tables:
  - TENANT_DB.members
  - TENANT_DB.member_subscriptions
  - TENANT_DB.membership_plans
  - TENANT_DB.tenant_settings
core_slots_used: 5
core_slots_budget: 7
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Communications Churn Recovery — Backend Feature Specification

## 1. Purpose & Bounded Context
Autonomous `manager-communications` leaf owning churned-member listing, churn recovery KPIs, and single-member win-back outreach queuing (`TENANT_DB.win_back_outreach`).

## 2. Role & 1:1 Frontend Ownership
Mirrors `frontend_manager/manager_communications/communications_churn_recovery/` 1:1 across all 3 endpoints without mutating sibling `communications-history` or `admin-communication` campaign tables.

## 3. Registered Endpoints
- `GET /api/v1/manager/communications/churned-members` (`?search`, `?reason`, `?page`, `?limit`, `?format=rag`)
- `GET /api/v1/manager/communications/churn-kpis` (`?format=rag`)
- `POST /api/v1/manager/communications/win-back` (`Idempotency-Key` UUIDv4 required)

## 4. Owned Tables & Migrations
- `TENANT_DB.win_back_outreach` (`WinBackOutreachEntity`)
- Migration: `1766483340000-ManagerCommChurnRecovery-CreateWinBackOutreachTable.ts` (`ADDITIVE / REVERSIBLE`, registry index 86)

## 5. Read-Only Same-DB Joins
Authorized read joins scoped by `gym_id`, `branch_id`, and `deleted_at IS NULL` across `members`, `member_subscriptions`, `membership_plans` (`gym_id`), and `tenant_settings` (`gym_id`).

## 6. Domain Rules & Honest Status Semantics
- Computes `daysSinceExit` using tenant IANA `business_timezone` from `tenant_settings` (fallback `Asia/Kolkata`).
- Queues win-back outreach as `SCHEDULED` (`sentCount: 0`, `deliveredCount: 0`, `failedCount: 0`) — never fabricates provider delivery receipts.
- Stores verified DB `members.full_name` (never client-supplied spoofed contact fields).

## 7. Authentication & RBAC
JWT auth + `@Roles(UserRole.MANAGER)` on both query and command controllers. Unauthenticated access throws `401 COMM.CHURN_RECOVERY.UNAUTHENTICATED`.

## 8. Multi-Tenancy Isolation
Physical DB-per-tenant routing + logical `(gym_id, branch_id, deleted_at IS NULL)` predicates on every query and mutation. Cross-branch target `memberId` returns `404`.

## 9. Validation & Sanitization
`ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`), HTML tag & control-character stripping via `sanitizePlainText`, UUID validation, and email subject >= 3 chars guard.

## 10. Idempotency & Transactions (Rule 103)
`POST /win-back` uses `IdempotencyService.executeOnce()` with durable PG `idempotency_keys` (`409` on payload mismatch, `X-Cache: IDEMPOTENCY_HIT` on replay) wrapping `UnitOfWorkService.execute()`.

## 11. Outbox Events & Audit Logging
Atomically writes `COMM.CHURN_RECOVERY.WIN_BACK_REQUESTED` to `events_outbox` and redacted `audit_logs` entry (zero raw phone/email PII persisted in event payloads or audit records).

## 12. Caching & Invalidation
Versioned tenant+branch-scoped Redis cache (`manager-comm-churn-recovery`), TTL `60s`, invalidated strictly inside `session.onAfterCommit()`.

## 13. Minor-Unit Money & Formatting (Rule 109)
`lifetimeValue` and `lifetimeValueMinor` emit exact integer minor units from `members.cached_paid_minor` alongside ISO-4217 `currency`. Zero float math or `/100` conversion.

## 14. RAG Markdown Support (Rule 117)
Both `GET` endpoints support `?format=rag` returning `text/markdown; charset=utf-8` with `maskPhone()` and `maskEmail()` PII redaction.

## 15. Error Handling & i18n
Typed `ChurnRecoveryDomainException` subclasses with `DOMAIN.ENTITY.REASON` codes and co-located EN/HI JSON files (`churn-recovery-locales/{en,hi}/`).

## 16. Known Conflicts & Contract Gaps
- `CONTRACT_MISSING`: No structured `churn_reason` enum column exists on `members` / `member_subscriptions` -> `reason` maps honestly to `'unknown'`.
- `CONTRACT_MISSING`: Frontend `winBackMessageRequestSchema` accepts non-UUID string (`'EX001'` in mocks); backend enforces UUID strictly (`400 COMM.CHURN_RECOVERY.INVALID_MEMBER_ID`).
- `SOURCE_CONFLICT`: Frontend `types.ts` comment says `// total INR paid` while `ManagerCommunicationsCampaignsFormatCurrency` divides `amountMinor / divisor`; backend emits integer minor units per Rule 109.
- `SOURCE_CONFLICT`: No live WhatsApp/SMTP adapter exists in workspace; outreach persists honestly as `status: 'scheduled'` with `sentCount: 0, deliveredCount: 0`.

## 17. File Size & Architecture Exceptions
Zero Rule 75 exceptions. All source files stay strictly below configured line limits and `EXEC_TS_COUNT` stays within `5-20`.

## 18. Rule 0I 5-Gate Matrix
1. FE route/tab: YES (`communications_churn_recovery`)
2. Entity/lifecycle: YES (`win_back_outreach` + churned read lifecycle)
3. Source file count: `19` executable TS files (within `5-20` Goldilocks target)
4. Standalone tests: YES (unit + contract specs, harness, seed, 8-state catalog)
5. DI/sibling isolation: YES (`0` sibling imports, `0` `.forRoot()`)

## 19. Test Coverage Summary
Jest unit & contract suites cover minor-unit anti-100x check, empty KPI calculation, RAG PII masking, UUID/subject validation, cross-branch 404, missing email 409, honest `SCHEDULED` persistence, outbox PII redaction, cache invalidation, 8-state catalog, RBAC metadata, filter normalization, and HTML sanitization.

## 20. Security & Privacy Controls
No raw PII in logs, outbox events, audit logs, or RAG markdown. Parameterized SQL only. Logical `sent_by_id` actor UUID without cross-DB FK (Rule 39B).

## 21. Runtime Verification Status (Rule 113)
`SOURCE_COMPLETE_LOCAL_TREE_VERIFIED`. Live PostgreSQL migration execution (`1766483340000`), `information_schema` diff, and Redis concurrency race checks are `DEFERRED_TO_HOST_RUNTIME`.

## 22. Version History
- `2026-12-28`: Initial autonomous implementation mirroring `frontend_manager/manager_communications/communications_churn_recovery` 1:1.
