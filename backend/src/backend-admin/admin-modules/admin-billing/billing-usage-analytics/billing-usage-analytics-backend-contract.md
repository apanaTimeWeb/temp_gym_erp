# `admin-billing/billing-usage-analytics` — Backend API Contract

## 1. `GET /api/v1/admin/usage`
- **Query:** `?format=json|rag` (optional)
- **Auth:** `Bearer <JWT>` (`UserRole.ADMIN`)
- **Success (`200 OK`, JSON):**
  - `data`: `{ tenantId (uuid), planName, planTier (STARTER|GROWTH|PRO|ENTERPRISE), billingCycleEnd (ISO-8601), monthlyPrice, monthlyPriceMinor (BIGINT string), currency (ISO-4217), smsSent, smsLimit, databaseGb, mediaGb, storageLimitGb, activeMembers, memberLimit, staffCount, staffLimit, branchCount, branchLimit, apiCallsToday, apiCallsLimit, usageHistory[] }`
- **Success (`200 OK`, RAG):** `Content-Type: text/markdown; charset=utf-8`
- **Errors:** `401` (`USAGE.AUTH.UNAUTHENTICATED`), `404` (`USAGE.NOT_FOUND`), `500` (`USAGE.QUERY.FAILED`)

## 2. `POST /api/v1/admin/usage/upgrade-request`
- **Headers:** `Authorization: Bearer <JWT>`, `Idempotency-Key: <UUIDv4>` (required)
- **Body:** `{ "planName": "STARTER" | "GROWTH" | "PRO" | "ENTERPRISE" }` (accepts TitleCase aliases)
- **Success (`201 Created`):**
  - `data`: `{ requestId (uuid), planName (STARTER|GROWTH|PRO|ENTERPRISE), status: "PENDING", requestedAt (ISO-8601) }`
  - Replay header: `X-Cache: IDEMPOTENCY_HIT`
- **Errors:** `400` (`USAGE.PLAN_TIER.INVALID`), `401` (`USAGE.AUTH.UNAUTHENTICATED`), `404` (`USAGE.PLAN.NOT_FOUND`), `409` (`USAGE.PLAN.ALREADY_CURRENT`, `USAGE.UPGRADE.ALREADY_PENDING`), `500` (`USAGE.MUTATION.FAILED`)
