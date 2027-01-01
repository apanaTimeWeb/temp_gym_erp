# Billing Subscription Plans — Backend API Contract

## `GET /api/v1/admin/subscriptions/fetchPlans`
- **Query:** `format?` (`json|rag`)
- **Response (`200 OK`):** `{ success: true, message, data: SaasPlanView[], requestId }` (or `text/markdown` when `format=rag`)

## `POST /api/v1/admin/subscriptions/upgradePlan`
- **Headers:** `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (required)
- **Body:** `{ planId: string (UUID), note?: string (<=500) }`
- **Response (`200 OK`):** `{ success: true, message, data: null, requestId }` (`X-Cache: IDEMPOTENCY_HIT` on replay)
- **Errors:** `SUB_PLANS.AUTH.UNAUTHENTICATED` (`401`), `SUB_PLANS.ID.INVALID` (`400`), `SUB_PLANS.NOT_FOUND` (`404`), `SUB_PLANS.ALREADY_CURRENT` (`409`), `SUB_PLANS.UPGRADE_ALREADY_PENDING` (`409`), `SUB_PLANS.QUERY.FAILED` (`500`), `SUB_PLANS.MUTATION.FAILED` (`500`).
