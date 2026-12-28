# Backend Contract — `staff-directory`

| Method & Path | Idempotent | Summary |
|---|---|---|
| `GET /api/v1/manager/hr/staff` | No | Paginated safe staff list + `meta` (`?format=rag` PII masked) |
| `GET /api/v1/manager/hr/staff/:staffId/attendance?month=YYYY-MM` | No | Monthly staff attendance history (`?format=rag`) |
| `GET /api/v1/manager/hr/staff/:id` | No | Safe staff profile detail w/ boolean KYC flags (`?format=rag` PII masked) |
| `POST /api/v1/manager/hr/staff` | Yes | Create staff + primary `branch_staff` link (AES-256-GCM KYC) |
| `PATCH /api/v1/manager/hr/staff/:id` | Yes | Partial update preserving omitted encrypted KYC fields |
| `DELETE /api/v1/manager/hr/staff/:id` | Yes | Soft-delete staff (`deleted_at = now()`, `status = 'INACTIVE'`) |
