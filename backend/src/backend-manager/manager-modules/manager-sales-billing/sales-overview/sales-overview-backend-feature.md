---
role: manager
domain: manager-sales-billing
submodule: sales-overview
route_prefix: /api/v1/manager/sales
mode: read-only
owned_tables: []
core_slots: 2/7
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Backend Feature Specification — `sales-overview`

## 1. Module Purpose
Read-only membership sales and collections reporting workspace for gym branch managers, matching `frontend_manager/manager_sales_billing/sales_overview` 1:1.

## 2. Owned Lifecycle & Scope
Pure read aggregation over authoritative `TENANT_DB` tables (`payments`, `payment_refunds`, `store_orders`, `members`, `member_subscriptions`, `membership_plans`, `tenant_settings`). Zero write endpoints and zero DDL ownership.

## 3. API Routes (Exact 1:1 Ownership)
- `GET /api/v1/manager/sales/overview` (`?range`, `?startDate`, `?endDate`, `?format=rag`)
- `GET /api/v1/manager/sales/membership-report` (`?range`, `?startDate`, `?endDate`, `?search`, `?page`, `?limit`, `?format=rag`)
- `GET /api/v1/manager/sales/pending-payments` (`?search`, `?page`, `?limit`, `?format=rag`)
- `GET /api/v1/manager/sales/all-memberships` (`?membershipFilter`, `?range`, `?startDate`, `?endDate`, `?search`, `?page`, `?limit`, `?format=rag`)

## 4. DTO & Validation Rules
Validated by global `ValidationPipe(transform, whitelist, forbidNonWhitelisted)`: ISO civil date regex (`YYYY-MM-DD`), allowlisted `SALES_RANGE_PRESETS` and `SALES_MEMBERSHIP_FILTER_INPUTS`, `page >= 1`, `1 <= limit <= 100`, `search <= 100`.

## 5. Authorization & RBAC
Class-level `@Roles(UserRole.MANAGER)` + `@ApiBearerAuth('jwt')` + explicit `@CurrentUser()` check throwing `401 SALES.OVERVIEW.UNAUTHENTICATED`.

## 6. Multi-Tenancy & DB Isolation
Reads `gymId` and `branchId` exclusively from `TenantContextService` (derived from verified JWT). Every SQL statement predicates `gym_id`, `branch_id` (where branch-scoped), and `deleted_at IS NULL`.

## 7. Financial Accuracy (Rule 118 & Minor Units)
- `revenue` = settled `payments` (`PAID|COMPLETED|SETTLED`) minus settled `payment_refunds` (`PROCESSED|DISBURSED`), integer minor units.
- `storeRevenue` = settled `store_orders` (`status = 'PAID'`), integer minor units.
- `membership-report` computes per-plan receivables/received/remaining/refunds and full-range `totals` before pagination.

## 8. Pending Payments Semantics (FE §19)
`data.total` holds the authoritative monetary sum of `cached_due_minor` across all matching rows; `data.totalCount` and `meta.total` hold the row count. `daysOverdue` is derived from `todayDate - COALESCE(sub.start_date, m.joined_date, m.created_at::date)` (bounded `>= 0`).

## 9. Timezone & Date Boundaries (Rule 71)
Resolves tenant IANA `business_timezone` from `tenant_settings` (fallback `Asia/Kolkata`). Custom range validates `startDate <= endDate`.

## 10. Database Ownership (Rule 39A)
Zero owned tables or migrations. Single-owner tables remain with `admin-finance`, `admin-members`, `admin-billing`, `manager-membership-plans`, and `manager-sales-billing/store-order-management`.

## 11. Concern-Split Repositories (Rule 7)
- `ManagerSalesOverviewAnalyticsRepository` (timezone, monthly overview, membership report)
- `ManagerSalesOverviewMembershipsRepository` (pending payments, all memberships)

## 12. Coupling & Isolation (Rule 0A.2)
Zero sibling imports, zero barrels, zero `forRoot()` calls, `2/7` core slots consumed.

## 13. Error Handling & Safe Leakage Prevention
DB failures log correlation `requestId` + stack server-side and throw `500 SALES.OVERVIEW.QUERY_FAILED`; never swallow errors as `0` or `[]`.

## 14. RAG Projections & PII Masking (Rules 53, 117)
All 4 GET routes support `?format=rag` via `map*ToRag`. Member `phone` and `email` are masked in Markdown projections; JSON retains `phone` for authorized MANAGER WhatsApp reminder actions.

## 15. Search & Wildcard Safety
`ILIKE` predicates escape `\`, `%`, and `_` via `escapeLikePattern()` with explicit `ESCAPE '\'`.

## 16. Caching & Redis Policy
No custom cache keys needed; global HTTP caching/TanStack Query scope isolation handles read freshness safely.

## 17. Events & Outbox
Zero emitted or consumed events (read-only reporting).

## 18. Rate Limiting
All 4 routes decorated with `@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)`.

## 19. Localization (EN / HI)
Co-located `sales-overview-locales/{en,hi}/manager-sales-overview-{messages,errors}.json`. Stable error codes remain untranslated.

## 20. Test & Harness Coverage
Unit & contract specs under `sales-overview-tests/unit/`, 8-state scenario catalog in `fixtures/`, and isolated harness in `harness/`. Live PG/Redis runtime checks remain `DEFERRED_TO_HOST_RUNTIME`.

## 21. Known Contract Notes
- `overview.month` emits unambiguous `YYYY-MM` strings (satisfies FE `z.string()`).
- `membership-report` emits numeric 1-based `id` per row matching FE `id: z.number().optional()`.
- `pending-payments` supports server pagination while preserving `total` (sum) + `totalCount` (count).

## 22. Versioning & History
Created as Unit 28 of `backend-manager` incremental 1:1 implementation.
