# `security-audit-logs-explorer` — Backend API Contract

1. `GET /api/v1/admin/audit-logs` (`?page&limit&actor&action&entityType&entityId&from&to&format=json|rag`) -> `data: AuditLogView[]`, `meta: { page, limit, total, totalPages, hasNextPage, hasPrevPage }`
2. `GET /api/v1/admin/audit-logs/kpis` -> `data: { totalLogs, actionsToday, uniqueActors, criticalEvents }`
3. `GET /api/v1/admin/audit-logs/actors` -> `data: { actors: string[] }`
4. `GET /api/v1/admin/audit-logs/:id` -> `data: AuditLogDetailView` (deep-redacted `before`/`after`, `metadata`, `ipAddress?`)

- **Auth:** `Bearer <jwt>` (`UserRole.ADMIN`), strict `gym_id = $1::uuid`
- **SLA:** `TIER_2_STANDARD_CRUD` (`200ms`), `idempotencyRequired: false`
- **Error Codes:** `401 AUDIT_LOGS.AUTH.UNAUTHENTICATED`, `400 AUDIT_LOGS.RANGE.INVALID`, `400 AUDIT_LOGS.ID.INVALID`, `404 AUDIT_LOGS.LOG.NOT_FOUND`, `500 AUDIT_LOGS.QUERY.FAILED`.
