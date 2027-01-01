# Domain Forbidden Rules — `manager-communications`

1. Never place business DTOs, entities, controllers, services, or repositories directly in `manager-communications/`.
2. Never import sibling `backend-manager` or `backend-admin` domain modules inside `manager-communications.module.ts`.
3. Never expose unauthenticated or cross-tenant communication endpoints.
4. Never bypass template ownership verification or unique trigger guards.
5. Never alter applied migrations or bypass `TENANT_DB` soft-delete filtering.
