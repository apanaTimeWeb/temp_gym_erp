# Domain API & Event Contract — `manager-help-support`

- **Sub-Module:** `support-tickets`
- **Base URL:** `/api/v1/manager/support-tickets` (exact 1:1 parity with frontend!)
- **Envelope:** Canonical `ApiResponse<T>` with `requestId` (and `meta: PaginationMeta` on list GET).
- **Events:** `SUPPORT.TICKET.{CREATED,REPLIED,UPDATED,DELETED}` (registered in `EVENT_REGISTRY.MANAGER`).
