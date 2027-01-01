# Domain API & Event Contract — `manager-communications`

- **Mounted Sub-Module:** `communications-automations`
- **Base URL:** `/api/v1/manager/communications/automations` (exact 1:1 parity with frontend!)
- **Envelope:** Canonical `ApiResponse<T>` with `requestId` (and `meta: PaginationMeta` on list GET).
- **Events:** `COMM.AUTOMATION.{CREATED,UPDATED,DELETED}` (registered in `EVENT_REGISTRY.MANAGER`).
