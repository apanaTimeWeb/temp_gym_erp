# Forbidden Patterns — `store-point-of-sale`

- NO trusting client-sent `price`, `total`, `status`, or preview coupon discounts as authoritative settlement values.
- NO duplicating `GET /manager/store/products` or `GET /manager/store/orders` (owned by sibling submodules).
- NO sibling `@Module`, entity, service, repository, DTO, or cache-key imports.
- NO non-atomic stock decrement outside `UnitOfWorkService` or without `FOR UPDATE` UUID-sorted row locking.
- NO emitting customer phone/name PII inside `events_outbox` or `audit_logs`.
- NO mutating orders without UUIDv4 `Idempotency-Key` enforcement.
- NO barrel `index.ts` files or `forRoot()` bootstrap calls.
