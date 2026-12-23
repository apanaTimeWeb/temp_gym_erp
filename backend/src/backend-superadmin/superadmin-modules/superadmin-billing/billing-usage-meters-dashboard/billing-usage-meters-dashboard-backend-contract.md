# API Contract — `billing-usage-meters-dashboard`

Base path: `/api/v1/superadmin/usage-meters` (`SUPERADMIN` Bearer JWT required).

- `GET /`: query `range?: this_week|this_month|custom`, `from?: YYYY-MM-DD`, `to?: YYYY-MM-DD`, `page>=1`, `limit<=200`, `format?: json|rag`. Returns `ApiSuccess<UsageMeter[]>` with `meta: PaginationMeta` (or Markdown when `format=rag`).
