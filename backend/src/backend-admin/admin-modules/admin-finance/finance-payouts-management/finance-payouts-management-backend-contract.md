# Finance Payouts Management — Backend API Contract

## Base Path
`/api/v1/admin/payouts` (Bearer JWT, `UserRole.ADMIN`, tenant `gymId` from JWT context)

## Endpoints (Strict 1:1 Ownership)
1. `GET /api/v1/admin/payouts` — paginated branch payouts (`PayoutWire[]` + `PaginationMeta`)
2. `GET /api/v1/admin/payouts/pnl` — real per-branch monthly P&L statement (`PnLEntryWire[]`)
3. `GET /api/v1/admin/payouts/kpis` — per-currency KPI rollups (`PayoutsKpiWire`)
4. `GET /api/v1/admin/payouts/:id` — single payout record by UUID (`PayoutWire`)

## Errors
- `401 PAYOUTS.AUTH.UNAUTHENTICATED`
- `400 PAYOUTS.ID.INVALID`
- `400 PAYOUTS.MONTH.INVALID`
- `404 PAYOUTS.BRANCH.NOT_FOUND`
- `404 PAYOUTS.RECORD.NOT_FOUND`
- `500 PAYOUTS.QUERY.FAILED`
