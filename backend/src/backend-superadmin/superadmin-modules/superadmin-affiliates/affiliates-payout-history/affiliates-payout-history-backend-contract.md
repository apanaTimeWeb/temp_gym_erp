# affiliates-payout-history — Backend API Contract

## Owned HTTP Endpoint (`@Controller('superadmin/affiliates')`, `@Roles(UserRole.SUPERADMIN)`)

| Method | Path                                           | Idempotency    | Status                        | Response                                                                                  |
| ------ | ---------------------------------------------- | -------------- | ----------------------------- | ----------------------------------------------------------------------------------------- |
| `GET`  | `/api/v1/superadmin/affiliates/payout-history` | No (read-only) | `200` / `400` / `401` / `403` | `ApiSuccess<AffiliatePayoutWireItem[]>` + `meta: PaginationMeta` (supports `?format=rag`) |

## Query Parameters

- `page`: int `>= 1` (default `1`)
- `limit`: int `1..100` (default `10`; FE `normalizePayoutHistoryUrlState()` clamps `> 100` to `100`)
- `search`: optional trimmed string (`<= 120` chars), escaped `ILIKE` on `a.name`, `p.affiliate_id::text`, and `p.reference_code`
- `status`: `'ALL' | 'COMPLETED' | 'PENDING'` (default `'ALL'`)
  - `'COMPLETED'` -> `p.status = 'PAID'`
  - `'PENDING'` -> `p.status IN ('PENDING', 'PROCESSING', 'FAILED')`
- `sortBy`: `'paidAt' | 'amount' | 'status'` (default `'paidAt'`), `sortOrder`: `'asc' | 'desc'` (default `'desc'`), deterministic tie-breaker `p.id ASC`

## Wire Field Mapping (`AffiliatePayoutRecordSchema` 1:1)

- `id` <- `p.id`
- `affiliateId` <- `p.affiliate_id`
- `affiliateName` <- `COALESCE(NULLIF(TRIM(a.name), ''), 'Deleted Partner')`
- `amount` <- `Number(p.amount_minor)` (`BIGINT` minor units)
- `currency` <- `p.currency` (ISO-4217 3-letter)
- `method` <- `p.method` (`'BANK_TRANSFER' | 'PAYPAL'`)
- `referenceId` <- `COALESCE(p.reference_code, '')`
- `status` <- `'PAID'` mapped to `'COMPLETED'`; `'PENDING' | 'PROCESSING' | 'FAILED'` mapped to `'PENDING'`
- `paidAt` <- `COALESCE(p.paid_at, p.created_at).toISOString()`

## Pending Product Decision Note

- Current FE `AffiliatePayoutStatusSchema` only accepts `'PENDING' | 'COMPLETED'`; DB also supports `'PROCESSING'` and `'FAILED'`. Adding dedicated UI badges for `'PROCESSING'`/`'FAILED'` requires a coordinated FE+BE contract change outside this read-only parity pass.
