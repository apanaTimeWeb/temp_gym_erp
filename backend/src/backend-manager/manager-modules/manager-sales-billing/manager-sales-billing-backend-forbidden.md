# Forbidden Actions — `manager-sales-billing` Domain Root

1. No business logic, controllers, services, repositories, DTOs, or entities in domain root.
2. No sibling coupling across `store-products-catalog`, `store-order-management`, `store-point-of-sale`, and `sales-overview`.
3. Do not import or mount uncompleted submodules.
4. No `.forRoot()` or `.forRootAsync()` calls at domain aggregator level.
5. No barrel `index.ts` files.
