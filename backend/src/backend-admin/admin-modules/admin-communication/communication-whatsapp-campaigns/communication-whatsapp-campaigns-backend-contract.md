# Communication WhatsApp Campaigns — Backend API Contract

## Base Path
`/api/v1/admin/campaigns` (Bearer JWT, `UserRole.ADMIN`, tenant `gymId` from JWT context)

## Owned Endpoints (Strict 1:1 Ownership)
- `GET /api/v1/admin/campaigns/audiences` — returns `{ id, name, description, memberCount }[]`.
- `GET /api/v1/admin/campaigns/templates` — returns `{ id, title, body, type, branchId, sortOrder }[]`.
- `GET /api/v1/admin/campaigns/recipients?audienceId&branchId&page&limit` — returns `{ recipients: { id, name, phone, branchName }[] }` + `meta: PaginationMeta` (masked phones `••••••XXXX`; `?format=rag` supported).

## Audience Enum (Rule 95)
`PENDING_FEES | EXPIRING_SOON | ALL_ACTIVE`.

## Errors
- `401 CAMPAIGNS.AUTH.UNAUTHENTICATED`
- `400 CAMPAIGNS.ID.INVALID | CAMPAIGNS.AUDIENCE.INVALID`
- `404 CAMPAIGNS.BRANCH.NOT_FOUND`
- `500 CAMPAIGNS.QUERY.FAILED`
