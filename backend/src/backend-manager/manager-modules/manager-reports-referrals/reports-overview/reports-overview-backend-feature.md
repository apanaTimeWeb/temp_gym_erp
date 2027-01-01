---
role: manager
domain: manager-reports-referrals
submodule: reports-overview
api_base: /api/v1/manager/reports
db_placement: TENANT_DB (read-only across 10 verified tables)
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Manager Reports Overview — Backend Feature Spec

## 1. Module Purpose
Single-branch KPI, P&L, attendance, member churn, expense breakdown, and trainer performance analytics mirroring `frontend_manager/manager_reports_referrals/reports_overview`.

## 2. Role Plane & Scope
Operational `MANAGER` role via JWT; strictly scoped to `(tenantContext.gymId, tenantContext.branchId)`.

## 3. Owned Entities & Tables
None (0 owned tables). Read-only same-DB queries across `payments`, `payment_refunds`, `expenses`, `branches`, `members`, `attendance_records`, `staff`, `pt_assignments`, `staff_ratings`, `tenant_settings`.

## 4. API Endpoints
`GET /api/v1/manager/reports/summary` (`?format=rag`) and preserved fail-closed `POST /api/v1/manager/reports/export` (`409 CONTRACT_CONFLICT`).

## 5. Request DTOs & Validation
`ReportsSummaryQueryDto`, `CreateManagerReportExportDto`.

## 6. Response Envelopes
Standard `ApiSuccess<T>` / `ApiFailure`.

## 7. Security & Multi-Tenancy
Every SQL query binds `gym_id`, `branch_id` (`staff.primary_branch_id`), and `deleted_at IS NULL`. `branchComparisons` returns caller branch only.

## 8. Rule 118 P&L Integrity
Net settled revenue minus `PROCESSED`/`DISBURSED` refunds; expenses `status = 'APPROVED'` strictly; negative `netProfit` preserved honestly.

## 9. Idempotency & Concurrency
`POST /reports/export` keeps `@Idempotent()` while failing closed `409`.

## 10. Transactions & Outbox
Read-only (zero writes or events).

## 11. Caching Strategy
No read cache on live reporting analytics.

## 12. Background Jobs & Schedulers
None (export blocked pending policy resolution).

## 13. External Adapters & Circuit Breakers
None.

## 14. RAG Projection (`?format=rag`)
`mapReportsSummaryToRag()` emits KPIs & P&L summary with zero member PII.

## 15. Localization (`en` / `hi`)
Co-located bundles in `reports-overview-locales/{en,hi}/`.

## 16. Error Taxonomy
`REPORTS.AUTH.UNAUTHENTICATED` (401), `REPORTS.SUMMARY.INVALID_DATE_RANGE` (400), `REPORTS.EXPORT.CONTRACT_CONFLICT` (409), `REPORTS.QUERY.FAILED` (500).

## 17. Rule 75 File Ceilings & Exceptions
All source files verified against ceilings (`controller<=200`, `service<=300`, `repo<=200`, `dto<=150`, `module<=100`, `mapper<=120`).

## 18. Core Dependencies (`2/7`)
`TenantContextService`, `TenantDataSourceManagerService`.

## 19. Known Conflicts & Gaps
See `reports-overview-backend-contract.md` §2 (`CONTRACT_CONFLICT` export, `CONTRACT_MISSING` benchmarks/retentionRate).

## 20. Test Strategy & Harness
Jest unit + contract specs covering 8-state catalog, RBAC, `@Idempotent`, negative `netProfit`, single-branch isolation, inverted range, export `409`, DB failure bubbling, and RAG output.

## 21. Standalone Compilation & Portability
`contracts/core-contracts.stub.ts` and `contracts/required-core-contracts.json` (`2/7`, zero sibling imports).

## 22. Change History
- Initial implementation as Unit 27/31 in `backend-manager` (completes `2/2` in `manager-reports-referrals`).
