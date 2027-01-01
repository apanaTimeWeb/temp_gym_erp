---
role: manager
domain: manager-communications
submodule: communications-history
api_prefix: /api/v1/manager/communications
owned_tables: []
read_only_tables:
  - TENANT_DB.manager_campaigns
  - TENANT_DB.tenant_settings
core_slots_used: 3
core_slots_budget: 7
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Communications History — Backend Feature Specification

## 1. Purpose & Bounded Context
Strictly read-only `manager-communications` leaf providing paginated campaign history listing and communication KPIs from `TENANT_DB.manager_campaigns`.

## 2. Role & 1:1 Frontend Ownership
Mirrors `frontend_manager/manager_communications/communications_history/` 1:1 across both read endpoints with zero mutations or sibling imports.

## 3. Registered Endpoints
- `GET /api/v1/manager/communications/campaigns` (`?search`, `?channel`, `?page`, `?limit=10`, `?format=rag`)
- `GET /api/v1/manager/communications/kpis` (`?format=rag`)

## 4. Owned Tables & Migrations
None (Rule 39A: `TENANT_DB.manager_campaigns` remains singly owned by `communications-compose`).

## 5. Read-Only Same-DB Joins
Authorized read-only SQL queries scoped by `gym_id`, `branch_id`, and `deleted_at IS NULL` against `manager_campaigns` (`tenant_settings` by `gym_id`).

## 6. Domain Rules & Honest KPIs
- `limit` defaults to `10` matching frontend `COMM_ITEMS_PER_PAGE = 10` (max `100`).
- Blank or `'all'` filters normalize to `undefined`.
- Unsupported URL channels (`sms`, `push`) return `{ campaigns: [], total: 0 }` honestly without fabricating records or throwing `400`.
- KPIs sum actual `sent_count` values and count `campaignsThisMonth` using tenant IANA `business_timezone` (`AT TIME ZONE`).
- DB errors always throw `500 COMM.HISTORY.QUERY_FAILED` (never silently converted to `0` or `[]`).

## 7. Authentication & RBAC
JWT auth + `@Roles(UserRole.MANAGER)` on `ManagerCommHistoryQueryController`.

## 8. Multi-Tenancy Isolation
Physical DB-per-tenant routing + logical `(gym_id, branch_id, deleted_at IS NULL)` predicates on every query.

## 9. Validation & Sanitization
`ValidationPipe` + `HistoryCampaignsQueryDto` (`Max(100)`, `MaxLength(100)`, channel allowlist, empty/`all` normalization).

## 10. Idempotency & Transactions
Not applicable (strictly read-only `GET` endpoints; zero mutations).

## 11. Outbox Events & Audit Logging
None emitted (read-only).

## 12. Caching & Invalidation
Tenant+branch-scoped Redis cache (`manager-comm-history`), TTL `60s`.

## 13. Minor-Unit Money & Formatting
Not applicable (no monetary columns returned).

## 14. RAG Markdown Support (Rule 117)
Both `GET` endpoints support `?format=rag` returning `text/markdown; charset=utf-8` (omitting raw message bodies).

## 15. Error Handling & i18n
Typed `HistoryDomainException` subclasses with `DOMAIN.ENTITY.REASON` codes and co-located EN/HI JSON files (`history-locales/{en,hi}/`).

## 16. Known Conflicts & Contract Gaps
- `SOURCE_CONFLICT`: Frontend URL filter allows `sms` and `push` channels, whereas `commChannelSchema` and `manager_campaigns` only persist `whatsapp` / `email`; backend returns empty `{ campaigns: [], total: 0 }` for `sms`/`push` honestly.
- **Note:** `campaigns` written by `communications-compose` persist with `status: 'scheduled'` and `sent_count: 0` until a live provider adapter confirms delivery.

## 17. File Size & Architecture Exceptions
Zero Rule 75 exceptions. All 12 executable TS files stay strictly below configured line limits.

## 18. Rule 0I 5-Gate Matrix
1. FE route/tab: YES (`communications_history`)
2. Entity/lifecycle: YES (read-only campaign history & KPI lifecycle)
3. Source file count: `12` executable TS files (`5-20` Goldilocks target)
4. Standalone tests: YES (unit + contract specs, harness, read-only seed helper, 8-state catalog)
5. DI/sibling isolation: YES (`0` sibling imports, `0` `.forRoot()`)

## 19. Test Coverage Summary
Jest unit & contract suites verify row mapping, empty KPI defaults, unsupported `sms`/`push` filter handling, DB failure propagation (`500`), RAG body redaction, Redis cache HIT bypass, 8-state catalog, RBAC metadata, `limit=10` default, and invalid channel/limit validation.

## 20. Security & Privacy Controls
Parameterized SQL only. Zero mutations. No raw message bodies in RAG markdown.

## 21. Runtime Verification Status (Rule 113)
`SOURCE_COMPLETE_LOCAL_TREE_VERIFIED`. Live PostgreSQL SQL & `information_schema` verification are `DEFERRED_TO_HOST_RUNTIME`.

## 22. Version History
- `2026-12-26`: Initial autonomous read-only implementation mirroring `frontend_manager/manager_communications/communications_history` 1:1.
