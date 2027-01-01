# superadmin-affiliates — Domain Forbidden Rules

1. `SuperadminAffiliatesModule` must remain a pure aggregator (zero controllers, services, repositories, or `exports:`).
2. Sibling submodules must NEVER import each other's modules, services, entities, repositories, DTOs, or helpers.
3. No global `forRoot()` / `forRootAsync()` or extra DB/Redis pools inside domain or submodules.
