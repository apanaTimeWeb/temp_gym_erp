# Domain Forbidden Rules — `manager-grievances`

1. Never place business DTOs, entities, controllers, services, or repositories directly in `manager-grievances/`.
2. Never import sibling `backend-manager` domain modules inside `manager-grievances.module.ts`.
3. Never expose unauthenticated or cross-tenant grievance routes.
4. Never weaken idempotency or pessimistic locking on grievance resolution endpoints.
5. Never alter applied migrations or bypass `TENANT_DB` soft-delete filtering.
