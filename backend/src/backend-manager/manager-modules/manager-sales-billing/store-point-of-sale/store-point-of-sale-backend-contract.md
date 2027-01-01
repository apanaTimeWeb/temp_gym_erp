# Backend Contract — `store-point-of-sale`

| Method & Path | Headers | Request Body | Response (`ApiSuccess<T>.data`) |
|---|---|---|---|
| `POST /api/v1/manager/store/orders` | `Authorization: Bearer <jwt>`, `Idempotency-Key: <UUIDv4>` | `{ items: [{ productId, qty, price? }], method, notes?, customerName?, customerId?, total?, status? }` | `{ id, orderNumber, total, currency, method, status: 'PAID', returnStatus: 'NONE', createdAt, gstAmount: 0, notes?, customerId?, items: [{ id, qty, price, product: { name, unit? } }] }` |

## Error Codes
- `401 STORE.POS.UNAUTHENTICATED`
- `400 STORE.POS.INVALID_ORDER`
- `400 STORE.POS.INVALID_PAYMENT_METHOD`
- `400 STORE.POS.INVALID_MEMBER_ID`
- `400 STORE.POS.MIXED_CURRENCY`
- `400 STORE.POS.INVALID_TOTAL`
- `404 STORE.POS.PRODUCT_UNAVAILABLE`
- `409 STORE.POS.INSUFFICIENT_STOCK`
- `409 STORE.POS.ORDER_NUMBER_CONFLICT`
- `500 STORE.POS.CHECKOUT_FAILED`

## Notes
- Client `price`, `total`, and `status` are ignored server-side; authoritative prices come from `TENANT_DB.store_products`.
- Exact retry with identical `Idempotency-Key` + payload replays original response with `x-cache: IDEMPOTENCY_HIT`; mismatched payload returns `409`.
- `GET /api/v1/manager/store/products` stays owned by `store-products-catalog` (no duplicate route registered).
