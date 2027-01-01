# Domain API & Event Contract — `manager-maintenance`

- **Sub-Module:** `maintenance-requests`
- **Base URL:** `/api/v1/manager/maintenance`
- **Envelope:** Canonical `ApiResponse<T>` with `requestId` (and `meta: PaginationMeta` on list GET).
- **Events:** `MAINTENANCE.TICKET.{CREATED,UPDATED,RESOLVED,DELETED}` (registered in `EVENT_REGISTRY.MANAGER`).
- **Frontend Drifts Recorded:** `/manager/maintenance` missing `/api/v1`; `estimatedCost` lacks `_minor` suffix and `currency`.
