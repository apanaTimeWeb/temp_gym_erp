# AI Repair Scope — `reports-overview`

## Editable Scope
- `backend/src/backend-manager/manager-modules/manager-reports-referrals/reports-overview/**`

## Authorized Host Wiring Only
- `backend/src/backend-manager/manager-modules/manager-reports-referrals/manager-reports-referrals.module.ts`

## Read-Only References
- `frontend/src/app/frontend_manager/manager_reports_referrals/reports_overview/**`
- `TENANT_DB.{payments,payment_refunds,expenses,branches,members,attendance_records,staff,pt_assignments,staff_ratings,tenant_settings}`

## Forbidden Edits
- Zero frontend modifications.
- Zero sibling imports, duplicate DDL, or cross-branch data exposure.
- Zero unapproved report export jobs until platform export `CONTRACT_CONFLICT` is resolved.

## Core Contract Budget
- `2/7` slots (`TenantContextService`, `TenantDataSourceManagerService`).
