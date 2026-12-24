# Domain: `admin-communication` — Backend Contract Index

## Mounted Routes (`communication-notices-and-announcements`)
- `GET /api/v1/admin/announcements`
- `GET /api/v1/admin/announcements/kpis`
- `POST /api/v1/admin/announcements` (`Idempotency-Key`)
- `PATCH /api/v1/admin/announcements/:id` (`Idempotency-Key`)
- `DELETE /api/v1/admin/announcements/:id` (`Idempotency-Key`)
- `PATCH /api/v1/admin/announcements/:id/pin` (`Idempotency-Key`)

## Mounted Routes (`communication-notifications-center`)
- `GET /api/v1/admin/notifications`
- `PATCH /api/v1/admin/notifications/read-all` (`Idempotency-Key`)
- `PATCH /api/v1/admin/notifications/:id/read` (`Idempotency-Key`)

## Mounted Routes (`communication-whatsapp-campaigns`)
- `GET /api/v1/admin/campaigns/audiences`
- `GET /api/v1/admin/campaigns/templates`
- `GET /api/v1/admin/campaigns/recipients`

All 3 `admin-communication` submodules are mounted and verified.
