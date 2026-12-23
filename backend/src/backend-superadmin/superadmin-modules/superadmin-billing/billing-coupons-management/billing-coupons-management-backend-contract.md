# billing-coupons-management — Backend API Contract

Base prefix: `/api/v1/superadmin/saas-billing/coupons` (`@Roles(UserRole.SUPERADMIN)`)

| Method | Path | Idempotent | Status | Notes |
| --- | --- | --- | --- | --- |
| `GET` | `/` | No | `200` | Supports `page`, `limit <= 100`, `search`, `status`/`statusFilter`, `kpi`, `range`, `startDate`, `endDate`, `?format=rag` |
| `GET` | `/:id/redemptions` | No | `200` / `404` | Real `platform_saas_coupon_redemptions` joined with `platform_gyms` & `platform_saas_plans` |
| `POST` | `/` | Yes (`UUIDv4`) | `201` / `400` / `409` | Blank `code` auto-generates; integer minor units for `EXACT`, `1..100` for `PERCENTAGE` |
| `PATCH` | `/:id` | Yes (`UUIDv4`) | `200` / `400` / `404` / `409` | `SELECT ... FOR UPDATE`; rejects empty body and `maxUses < usedCount` |
| `PATCH` | `/:id/status` | Yes (`UUIDv4`) | `200` / `400` / `404` | Accepts strictly `ACTIVE | INACTIVE` (`INACTIVE → DISABLED`) |
| `DELETE` | `/:id` | Yes (`UUIDv4`) | `200` / `404` | Soft-delete (`data: null`) preserving immutable redemptions |
| `POST` | `/:id/restore` | Yes (`UUIDv4`) | `200` / `404` / `409` | Clears `deleted_at`; `409` if already active or duplicate active code (`23505`) |
