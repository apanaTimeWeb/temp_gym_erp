# API & Event Contract: `admin-hr/hr-staff-management`

## Endpoints
- `GET /api/v1/admin/hr/staff` (`search, role, branch, branchId, sortKey, sortDir, page, limit, format=rag`) -> `ApiSuccess<{ staff, total }>` + `PaginationMeta`.
- `GET /api/v1/admin/hr/staff/:id` (`format=rag`) -> `ApiSuccess<StaffWire>`.
- `POST /api/v1/admin/hr/staff` (`Idempotency-Key: UUIDv4`) -> `201 Created` `ApiSuccess<StaffWire>`.
- `PATCH /api/v1/admin/hr/staff/:id` (`Idempotency-Key: UUIDv4`) -> `200 OK` `ApiSuccess<StaffWire>`.
- `DELETE /api/v1/admin/hr/staff/:id` (`Idempotency-Key: UUIDv4`) -> `200 OK` `ApiSuccess<null>`.
- `POST /api/v1/admin/hr/staff/bulk-deactivate` (`Idempotency-Key: UUIDv4`, `{ ids }`) -> `200 OK` `ApiSuccess<null>`.

## Events
- `HR.STAFF.CREATED`, `HR.STAFF.UPDATED`, `HR.STAFF.DELETED`, `HR.STAFF.BULK_DEACTIVATED`.

## Error Codes
- `HR_STAFF.AUTH.REQUIRED` (`401`), `HR_STAFF.ID.INVALID` (`400`), `HR_STAFF.JOIN_DATE.INVALID` (`400`), `HR_STAFF.FINANCE_FIELD.FORBIDDEN` (`400`), `HR_STAFF.RECORD.NOT_FOUND` (`404`), `HR_STAFF.BRANCH.NOT_FOUND` (`404`), `HR_STAFF.EMAIL.DUPLICATE` (`409`), `HR_STAFF.EMPLOYEE_CODE.DUPLICATE` (`409`), `HR_STAFF.QUERY.FAILED` (`500`), `HR_STAFF.MUTATION.FAILED` (`500`).
