# Domain Forbidden Rules — `manager-maintenance`

1. Never place business DTOs, entities, controllers, services, or repositories directly in `manager-maintenance/`.
2. Never import sibling `backend-manager` domain modules inside `manager-maintenance.module.ts`.
3. Never expose unauthenticated or cross-tenant maintenance routes.
4. Never store monetary repair estimates as floats or without ISO-4217 `currency`.
5. Never alter applied migrations or bypass `TENANT_DB` soft-delete filtering.
