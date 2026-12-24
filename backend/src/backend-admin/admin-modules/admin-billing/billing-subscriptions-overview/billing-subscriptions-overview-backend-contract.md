# Billing Subscriptions Overview — Backend API Contract

## `GET /api/v1/admin/subscriptions/fetchSubscription`
- **Query:** `format?` (`json|rag`)
- **Response (`200 OK`):** `{ success: true, message, data: CurrentSubscriptionView, requestId }` (`404` if no active subscription)

## `GET /api/v1/admin/subscriptions/fetchKPIs`
- **Query:** `format?` (`json|rag`)
- **Response (`200 OK`):** `{ success: true, message, data: SubscriptionKpisView, requestId }` (`404` if no active subscription)

## `POST /api/v1/admin/subscriptions/toggleAutoRenew`
- **Headers:** `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (required)
- **Response (`200 OK`):** `{ success: true, message, data: null, requestId }` (`X-Cache: IDEMPOTENCY_HIT` on replay)
- **Errors:** `SUB_OVERVIEW.AUTH.UNAUTHENTICATED` (`401`), `SUB_OVERVIEW.NOT_FOUND` (`404`), `SUB_OVERVIEW.QUERY.FAILED` (`500`), `SUB_OVERVIEW.MUTATION.FAILED` (`500`).
