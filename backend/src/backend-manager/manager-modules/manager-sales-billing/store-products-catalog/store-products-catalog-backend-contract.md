# Frozen API & Event Contract — `store-products-catalog`

## Base Path
`/api/v1/manager/store` (Role: `MANAGER`, Tenant DB: `TENANT_DB`)

## HTTP Endpoints
| Method | Path | Idempotency-Key | Status | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/v1/manager/store/summary` | No | `200` | `StoreSummaryWire` (`?format=rag` supported) |
| `GET` | `/api/v1/manager/store/products` | No | `200` | `{ products: StoreProductWire[], total: number }` + `meta: PaginationMeta` (`?format=rag` supported) |
| `GET` | `/api/v1/manager/store/products/:id` | No | `200` | `StoreProductWire` (`?format=rag` supported) |
| `POST` | `/api/v1/manager/store/products` | Required (UUIDv4) | `201` | `StoreProductWire` |
| `PATCH` | `/api/v1/manager/store/products/:id` | Required (UUIDv4) | `200` | `StoreProductWire` |
| `DELETE` | `/api/v1/manager/store/products/:id` | Required (UUIDv4) | `200` | `{ id: string }` |

## Money Contract (Rule 109)
- `price` (wire) = `price_minor` (DB integer `>= 0`).
- `costPrice` (wire) = `cost_price_minor` (DB integer `>= 0`, nullable).
- `totalRevenue` (wire summary) = `SUM(store_orders.total_minor) FILTER (WHERE status = 'PAID')`.
- `currency` = ISO-4217 uppercase 3-letter string (`'INR'` default).

## Emitted Durable Events (`events_outbox`)
- `STORE.PRODUCT.CREATED` (v1)
- `STORE.PRODUCT.UPDATED` (v1)
- `STORE.PRODUCT.DELETED` (v1)
