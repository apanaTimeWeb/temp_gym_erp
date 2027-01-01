# Domain: `admin-members` — Backend Contract Index

## Mounted Routes (`members-directory`)
- `GET /api/v1/admin/members/summary`
- `GET /api/v1/admin/members/list`
- `GET /api/v1/admin/members/export`
- `GET /api/v1/admin/members/:id`

## Mounted Routes (`members-blacklist-management`)
- `GET /api/v1/admin/blacklist/kpis`
- `GET /api/v1/admin/blacklist`
- `POST /api/v1/admin/blacklist` (`Idempotency-Key` UUIDv4)
- `DELETE /api/v1/admin/blacklist/:id/remove` (`Idempotency-Key` UUIDv4)
- `PATCH /api/v1/admin/blacklist/:id/propagate` (`Idempotency-Key` UUIDv4)
- `PATCH /api/v1/admin/blacklist/:id` (`Idempotency-Key` UUIDv4)
