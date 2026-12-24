# Gym Health Alerts Monitoring — Backend API Contract

## `GET /api/v1/admin/gym-health-alerts`
- **Query:** `severity?` (`ALL|CRITICAL|WARNING|INFO`), `search?`, `branchId?` (UUID or `ALL`), `page?` (`1`), `limit?` (`1..100`, default `10`), `format?` (`json|rag`)
- **Response (`200 OK`):** `{ success: true, message, data: GymHealthAlertView[], meta: PaginationMeta, requestId }` (or `text/markdown` when `format=rag`)

## `GET /api/v1/admin/gym-health-alerts/summary`
- **Query:** `branchId?` (UUID or `ALL`), `format?` (`json|rag`)
- **Response (`200 OK`):** `{ success: true, message, data: { totalAlerts, criticalAlerts, warningAlerts, infoAlerts }, requestId }` (or `text/markdown` when `format=rag`)

## `POST /api/v1/admin/gym-health-alerts/:id/dismiss`
- **Headers:** `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (required)
- **Response (`200 OK`):** `{ success: true, message, data: null, requestId }` (`X-Cache: IDEMPOTENCY_HIT` on replay)
- **Errors:** `HEALTH_ALERTS.AUTH.UNAUTHENTICATED` (`401`), `HEALTH_ALERTS.ID.INVALID` (`400`), `HEALTH_ALERTS.SEVERITY.INVALID` (`400`), `HEALTH_ALERTS.NOT_FOUND` (`404`), `HEALTH_ALERTS.ALREADY_DISMISSED` (`409`), `HEALTH_ALERTS.QUERY.FAILED` (`500`), `HEALTH_ALERTS.MUTATION.FAILED` (`500`).
