# Domain API & Event Contract — `manager-membership-plans`

- **Sub-Module:** `membership-lifecycle`
- **Base URL:** `/api/v1/manager/plans` (exact 1:1 parity with frontend!)
- **Envelope:** Canonical `ApiResponse<T>` with `requestId` (and `meta: PaginationMeta` on list GET).
- **Events:** `MEMBERSHIP.PLAN.{CREATED,UPDATED,DELETED}`, `MEMBERSHIP.CHANGE_REQUEST.CREATED`, `MEMBERSHIP.SUBSCRIPTION.{ACTIVATED,RENEWED,FROZEN}`.
