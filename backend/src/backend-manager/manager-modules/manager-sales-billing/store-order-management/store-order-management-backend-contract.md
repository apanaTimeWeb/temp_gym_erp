# Frozen API & Event Contract — `store-order-management`

## Base Path
`/api/v1/manager/store/orders` (Role: `MANAGER`, Tenant DB: `TENANT_DB`, Read-Only)

## HTTP Endpoints
| Method | Path | Idempotency-Key | Status | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/v1/manager/store/orders` | No | `200` | `{ orders: StoreOrderWire[], total: number }` + `meta: PaginationMeta` (`?format=rag` supported) |
| `GET` | `/api/v1/manager/store/orders/:id` | No | `200` | `StoreOrderWire` (`?format=rag` supported) |

## Enum & Conflict Notes
- DB `store_orders_status_enum`: `'PENDING' | 'PAID' | 'CANCELLED' | 'REFUNDED'`.
- `SOURCE_CONFLICT`: FE mock fixtures use `'COMPLETED'`; backend keeps DB enum authoritative (Rule 95).
- DB `store_orders_return_status_enum`: `'NONE' | 'PARTIAL' | 'FULL'`.
- `method`: `'CASH' | 'UPI' | 'CARD' | 'BANK_TRANSFER' | 'CHEQUE' | 'ONLINE_GATEWAY'` (legacy `NULL` -> wire `'UNSPECIFIED'`).

## Money Contract (Rule 109)
- `total`, `gstAmount`, `items[].price` are non-negative integer minor units + ISO-4217 uppercase `currency` (`'INR'` default).
