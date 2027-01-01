# Forbidden Actions — `manager-reports-referrals` Domain Root

1. No business logic, controllers, services, repositories, DTOs, or entities in domain root.
2. No sibling coupling between `referrals-rewards` and `reports-overview`.
3. Do not import or mount uncompleted submodules (`reports-overview`).
4. No `.forRoot()` or `.forRootAsync()` calls at domain aggregator level.
5. No barrel `index.ts` files.
