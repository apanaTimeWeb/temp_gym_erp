---
role: manager
domain: manager-dashboard
submodule: dashboard-overview
api_prefix: /api/v1/manager/dashboard
owned_tables: []
read_only_tables:
  - TENANT_DB.members
  - TENANT_DB.member_subscriptions
  - TENANT_DB.membership_plans
  - TENANT_DB.payments
  - TENANT_DB.payment_refunds
  - TENANT_DB.staff
  - TENANT_DB.store_products
  - TENANT_DB.inquiries
  - TENANT_DB.attendance_records
  - TENANT_DB.pt_assignments
  - TENANT_DB.tenant_settings
core_slots_used: 3
core_slots_budget: 7
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Dashboard Overview — Backend Feature Specification

## 1. Purpose & Bounded Context
Strictly read-only `manager-dashboard` leaf aggregating branch KPIs, settled net revenue (Rule 118), 6-month growth/revenue series, plan/status distributions, recent members/payments, pending dues, and expiring memberships.

## 2. Role & 1:1 Frontend Ownership
Mirrors `frontend_manager/manager_dashboard/dashboard_overview/` 1:1 via `GET /api/v1/manager/dashboard/stats`.

## 3. Registered Endpoints
- `GET /api/v1/manager/dashboard/stats` (`?range`, `?startDate`, `?endDate`, `?recentMembersSearch`, `?recentMembersPage`, `?recentMembersLimit`, `?format=rag`)

## 4. Owned Tables & Migrations
None (Rule 39A).

## 5. Read-Only Same-DB Joins & Concern-Split Repos (Rule 7)
- `MetricsRepository`: `members`, `staff`, `store_products`, `inquiries`, `attendance_records`, `pt_assignments`, `tenant_settings`
- `FinanceRepository`: `payments`, `payment_refunds`, `members`
- `ListsRepository`: `members`, `member_subscriptions`, `membership_plans`, `payments`

## 6. Domain Rules — Single Net Revenue Formula (Rule 118)
- Gross settled revenue filters strictly `payments.status IN ('PAID','COMPLETED','SETTLED')`.
- Refunds deduct strictly `payment_refunds.status IN ('PROCESSED','DISBURSED')` consistently across `totalRevenue`, `monthlyRevenue`, `todayCollection`, and `revenueChart`.
- All date boundaries anchored to tenant IANA `business_timezone` (fallback `Asia/Kolkata`, Rule 71).

## 7. Authentication & RBAC
JWT auth + `@Roles(UserRole.MANAGER)`.

## 8. Multi-Tenancy Isolation
Physical DB-per-tenant routing + logical `(gym_id, branch_id, deleted_at IS NULL)` predicates (`primary_branch_id` on `staff`, `gym_id` on `membership_plans` & `tenant_settings`).

## 9. Validation & Sanitization
`ValidationPipe` + `DashboardOverviewStatsQueryDto` (`range` allowlist, `YYYY-MM-DD` regex, `recentMembersLimit <= 50`, blank search normalization, `startDate <= endDate` check).

## 10. Idempotency & Transactions
Not applicable (strictly read-only `GET`).

## 11. Outbox Events & Audit Logging
None emitted (read-only).

## 12. Caching & Invalidation
Tenant+branch-scoped Redis cache (`manager-dashboard-overview`), TTL `45s`.

## 13. Minor-Unit Money & Formatting (Rule 109)
All monetary fields emit exact integer minor units (`ZERO /100`, `ZERO floats`).

## 14. RAG Markdown Support (Rule 117)
`GET /stats?format=rag` returns `text/markdown; charset=utf-8` summarizing KPIs without member contact PII.

## 15. Error Handling & i18n
Typed `DashboardOverviewDomainException` subclasses + co-located EN/HI JSON files.

## 16. Known Conflicts & Contract Gaps
- `recentMembers`, `recentPayments`, `pendingPaymentsList`, and `expiringMemberships` use integer minor units directly from PG (`cached_paid_minor`, `cached_due_minor`, `amount_minor`).

## 17. File Size & Architecture Exceptions
Zero Rule 75 exceptions (repos split by concern per Rule 7).

## 18. Rule 0I 5-Gate Matrix
1. FE route/tab: YES (`dashboard_overview`)
2. Entity/lifecycle: YES (read-only analytics aggregate)
3. Source file count: `14` executable TS files (`5-20` Goldilocks target)
4. Standalone tests: YES (unit + contract specs, harness, read-only seed helper, 8-state catalog)
5. DI/sibling isolation: YES (`0` sibling imports, `0` `.forRoot()`)

## 19. Test Coverage Summary
Jest unit & contract suites verify date-window rollover, inverted custom range `400`, rate calculations, minor-unit parity, DB error `500`, Redis HIT bypass, RAG output, 8-state catalog, RBAC metadata, and DTO bounds.

## 20. Security & Privacy Controls
Parameterized SQL only. Zero mutations. Zero member phone/email PII returned in JSON or RAG.

## 21. Runtime Verification Status (Rule 113)
`SOURCE_COMPLETE_LOCAL_TREE_VERIFIED`. Live PostgreSQL SQL queries and `information_schema` diff are `DEFERRED_TO_HOST_RUNTIME`.

## 22. Version History
- `2026-12-26`: Initial autonomous read-only implementation mirroring `frontend_manager/manager_dashboard/dashboard_overview` 1:1.
