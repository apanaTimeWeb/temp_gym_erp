# Contract — `manager-reports-referrals/reports-overview`

## 1. HTTP Endpoints (1:1 Parity)
| Method | Path | Auth & Guard | Status | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/v1/manager/reports/summary` | JWT + `@Roles(UserRole.MANAGER)` | Live (`?format=rag`) | `ReportSummary` (single-branch scoped) |
| `POST` | `/api/v1/manager/reports/export` | JWT + `@Roles(UserRole.MANAGER)` + `@Idempotent()` | `409 CONTRACT_CONFLICT` | Fail-closed pending export policy approval |

## 2. Documented Conflicts & Notes
- `CONTRACT_CONFLICT` (`POST /reports/export`): FE §19 documents disagreement with platform Admin/Superadmin-only export policy; endpoint kept registered and fails closed `409 REPORTS.EXPORT.CONTRACT_CONFLICT`.
- `CONTRACT_MISSING` (`benchmarks`, `trainerPerformance.retentionRate`): no target benchmark or cohort retention tables exist (`benchmarks` omitted; `retentionRate: 0`).
- **Branch Isolation:** `branchComparisons` returns caller's branch only (`isCurrentBranch: true`), preventing sibling-branch revenue leaks.
