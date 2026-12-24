# Members Blacklist Management — Backend Contract

## Endpoints
1. `GET /api/v1/admin/blacklist/kpis?format={json|rag}` -> `ApiResponse<BlacklistKpiWire>`
2. `GET /api/v1/admin/blacklist?page=&limit=&search=&scope=&branchId=&gymId=&isActive=&sortKey=&sortDir=&format={json|rag}` -> `ApiResponse<BlacklistedMemberWire[]>` + `PaginationMeta`
3. `POST /api/v1/admin/blacklist` (`Idempotency-Key` UUIDv4) -> `201 ApiResponse<BlacklistedMemberWire>`
4. `DELETE /api/v1/admin/blacklist/:id/remove` (`Idempotency-Key` UUIDv4) -> `200 ApiResponse<null>`
5. `PATCH /api/v1/admin/blacklist/:id/propagate` (`Idempotency-Key` UUIDv4) -> `200 ApiResponse<BlacklistedMemberWire>`
6. `PATCH /api/v1/admin/blacklist/:id` (`Idempotency-Key` UUIDv4) -> `200 ApiResponse<BlacklistedMemberWire>`

## Canonical Enums (Rule 95)
- `scope`: `GLOBAL | SPECIFIC` (filter accepts `ALL | GLOBAL | SPECIFIC`).

## Events Emitted
`MEMBERS.BLACKLIST.ADDED`, `MEMBERS.BLACKLIST.REMOVED`, `MEMBERS.BLACKLIST.TOGGLED`, `MEMBERS.BLACKLIST.PROPAGATED`.
