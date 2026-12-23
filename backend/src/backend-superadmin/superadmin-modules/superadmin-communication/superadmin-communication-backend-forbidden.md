# superadmin-communication — Domain Forbidden Invariants

1. **Zero business logic in domain root.** Only `superadmin-communication.module.ts`, master docs, dependencies map, Postman collection, and child autonomous submodules live here (`Rule 0A.2`).
2. **Zero parent shared folders (`common/`, `shared/`, `utils/`).** Helpers stay WET inside each submodule (`Rule 8 Edge Case C`).
3. **Zero sibling submodule imports or HTTP calls.** `broadcasts`, `messaging-center`, and `notifications` remain isolated (`Rule 0I`).
4. **Zero `exports:` on aggregator module.** Keep DI strictly quarantined (`Rule 0A.2`).
5. **No fake external deliveries.** Queue rows stay `PENDING` with durable outbox events until worker dispatch (`Rule 113`).
