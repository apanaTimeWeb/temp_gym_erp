# Billing Plans Catalog — Backend Contract

## Endpoints
1. `GET /api/v1/admin/plans/fetchAllPlans?search=&tier=&isActive=&sortKey=&sortDir=&page=&limit=&format={json|rag}` -> `ApiResponse<PlanWire[]>` + `PaginationMeta`
2. `GET /api/v1/admin/plans/:id?format={json|rag}` -> `ApiResponse<PlanWire>`
3. `POST /api/v1/admin/plans/createPlan` (`Idempotency-Key` UUIDv4) -> `201 ApiResponse<PlanWire>`
4. `POST /api/v1/admin/plans/updatePlan` (`Idempotency-Key` UUIDv4) -> `200 ApiResponse<PlanWire>`
5. `DELETE /api/v1/admin/plans/deletePlan` (`Idempotency-Key` UUIDv4) -> `200 ApiResponse<null>`

## Canonical Enums & Money (Rules 95 & 109)
- `tier`: `BRONZE | SILVER | GOLD` (filter accepts `ALL`)
- Monetary fields: integer minor units + ISO-4217 `currency`; tax in integer `taxRateBps` (`0..10000`).
