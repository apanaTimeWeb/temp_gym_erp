# audit-compliance-global-audit-overview — Backend API Contract

## 1. Owned Endpoint (`Unit 10`)

### `GET /api/v1/superadmin/audit-logs`
- **Auth:** Bearer JWT, `@Roles(UserRole.SUPERADMIN)`
- **Rate Limit:** `RATE_LIMIT_TIERS.AUTHENTICATED_READ`
- **Idempotency:** Not applicable (`GET`)
- **Query Params (`SuperadminGlobalAuditQueryDto`, `forbidNonWhitelisted: true`):**
  - `page?: number` (int ≥ `1`, default `1`, clamped to `totalPages`)
  - `limit?: number` (int `1..100`, default `20`)
  - `search?: string` (max `200`, escaped `ILIKE` on action, actor, resource, entityId, gymName)
  - `severity?: 'ALL' | 'INFO' | 'WARNING' | 'CRITICAL'` (default `'ALL'`)
  - `actorType?: 'ALL' | 'SUPERADMIN' | 'SYSTEM' | 'TENANT'` (default `'ALL'`)
- **Response (`200 OK`, `ApiSuccess<GlobalAuditLogWire[]>` with `meta`):**
  - `meta`: `{ total, page, limit, totalPages (>= 1), hasNextPage, hasPrevPage }`
  - `data[]`: `{ id, timestamp (ISO UTC), actor, actorRole?, tenantId?, tenantName?, actorType, action, resource, resourceId, details, ipAddress, sessionId?, severity }`
- **RAG Mode (`?format=rag`):** `text/markdown`, IP-free and email-free.
- **Error Codes:** `401 AUTH.TOKEN.MISSING`, `403 AUTH.ROLE.FORBIDDEN`, `400 VALIDATION.DTO.FAILED`.

## 2. Approved External Owner Endpoint Called by FE Leaf

| FE `url_config.ts` Key | Method & Full Path | Owning BE Submodule | Status |
| --- | --- | --- | --- |
| `EXPORT` | `POST /api/v1/superadmin/export-data` | `superadmin-account/account-profile-overview` (Unit 01) | Live (FE aligned from `'/export-data'`) |
