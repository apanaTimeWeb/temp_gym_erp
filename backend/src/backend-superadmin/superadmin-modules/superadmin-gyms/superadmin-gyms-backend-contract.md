# superadmin-gyms — Master Domain Contract

| Method | Path | Owner | Role | Notes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/superadmin/gyms` | `gyms-directory` | `SUPERADMIN` | Paginated (`plan`, `monthlyRevenue` sort) + `?format=rag` |
| `GET` | `/api/v1/superadmin/gyms/plans` | `gyms-directory` | `SUPERADMIN` | Active plans (`ANNUAL / 12`), before `/:gymId` |
| `GET` | `/api/v1/superadmin/gyms/stats` | `gyms-directory` | `SUPERADMIN` | `GymStatsSchema` |
| `GET` | `/api/v1/superadmin/gyms/export` | `gyms-directory` | `SUPERADMIN` | Stub (`Rule 81`) |
| `GET` | `/api/v1/superadmin/gyms/:gymId` | `gyms-directory` | `SUPERADMIN` | UUID |
| `POST` | `/api/v1/superadmin/gyms` | `gyms-directory` | `SUPERADMIN` | `@Idempotent()`, `23505 -> 409` |
| `POST` | `/api/v1/superadmin/gyms/provision` | `gyms-directory` | `SUPERADMIN` | `Rule 39` state machine |
| `POST` | `/api/v1/superadmin/gyms/:gymId/email` | `gyms-directory` | `SUPERADMIN` | `@Idempotent()`, outbox `QUEUED` (`{}`) |
| `PATCH` | `/api/v1/superadmin/gyms/:gymId` | `gyms-directory` | `SUPERADMIN` | Partial update |
| `PATCH` | `/api/v1/superadmin/gyms/:gymId/status` | `gyms-directory` | `SUPERADMIN` | Combined `status` or explicit axes |
| `POST` | `/api/v1/superadmin/gyms/:gymId/impersonate` | `gyms-directory` | `SUPERADMIN` | Stub (`Rule 81`) |
| `DELETE` | `/api/v1/superadmin/gyms/:gymId` | `gyms-directory` | `SUPERADMIN` | Soft-delete (`{}`) |
| `GET` | `/api/v1/superadmin/gym-detail/business-overview` | `gyms-detail` | `SUPERADMIN` | `?gymId=<uuid>` |
