# API & Event Contract: `admin-security/security-permissions-management`

## Endpoints
1. `GET /api/v1/admin/permissions` (`?format=json|rag`) — `UserRole.ADMIN` -> `ApiSuccess<RolePermissionsWire[]>` (uppercase roles).
2. `GET /api/v1/admin/permissions/overrides` (`?format=json|rag`) — `UserRole.ADMIN` -> `ApiSuccess<StaffOverrideWire[]>`.
3. `PATCH /api/v1/admin/permissions/:staffId` — `UserRole.ADMIN`, `Idempotency-Key: UUIDv4`, `{ permission, enabled }` -> `ApiSuccess<StaffOverrideWire>` (`X-Cache: IDEMPOTENCY_HIT` on replay, `409` on mismatch).
4. `POST /api/v1/admin/permissions/:staffId/reset` — `UserRole.ADMIN`, `Idempotency-Key: UUIDv4` -> `ApiSuccess<null>` (`200 OK`, idempotent reset).

## Events
- `PERMISSIONS.STAFF.OVERRIDE_UPDATED` (v1) -> `TENANT_DB.events_outbox`
- `PERMISSIONS.STAFF.RESET` (v1) -> `TENANT_DB.events_outbox`

## Error Codes
- `PERMISSIONS.AUTH.REQUIRED` (`401`)
- `PERMISSIONS.STAFF.INVALID_ID` (`400`)
- `PERMISSIONS.KEY.UNSUPPORTED` (`400`)
- `PERMISSIONS.SELF.MODIFICATION_FORBIDDEN` (`403`)
- `PERMISSIONS.ROLE.PROTECTED` (`403`)
- `PERMISSIONS.STAFF.NOT_FOUND` (`404`)
- `PERMISSIONS.QUERY.FAILED` (`500`)
- `PERMISSIONS.UPDATE.FAILED` (`500`)
