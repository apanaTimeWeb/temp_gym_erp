# Domain API & Event Contract — `manager-grievances`

- **Sub-Module:** `grievance-resolution`
- **Base URL:** `/api/v1/manager/grievance`
- **Envelope:** Canonical `ApiResponse<T>` with `requestId` (and `meta: PaginationMeta` on list GET).
- **Events:** `GRIEVANCES.TICKET.{CREATED,UPDATED,RESOLVED,DELETED}` (registered in `EVENT_REGISTRY.MANAGER`).
- **Frontend Prefix Note:** Frontend `url_config.ts` currently declares `/manager/grievance` without `/api/v1` (`FRONTEND_CHANGE_REQUIRED` / `CONFIG_DRIFT`).
