# account-profile-overview — API & Event Contract

- `GET /api/v1/superadmin/profile` (`@Roles(SUPERADMIN)`, `AUTHENTICATED_READ`, `TIER_1_REAL_TIME`, supports `?format=rag`) -> `{ id, name, email, phone?, timezone?, language?, role: 'SUPERADMIN', avatarUrl?, lastLoginAt, createdAt, twoFactorEnabled }`
- `PATCH /api/v1/superadmin/profile` (`@Roles(SUPERADMIN)`, `@Idempotent()`, `AUTHENTICATED_WRITE`, `TIER_2_STANDARD_CRUD`) -> `{ name, phone, timezone?, language? }` -> `200 OK` updated profile (`X-Cache: IDEMPOTENCY_HIT` on replay)
- `POST /api/v1/superadmin/export-data` (`@Roles(SUPERADMIN)`, `@Idempotent()`, `AUTHENTICATED_WRITE`, `TIER_4_ASYNC_BACKGROUND`) -> `202 Accepted` `{ success: true, message, data: null, requestId }` (`X-Cache: IDEMPOTENCY_HIT` on replay)
- **Events:** `SUPERADMIN.ACCOUNT_PROFILE.UPDATED`, `SUPERADMIN.ACCOUNT_EXPORT.REQUESTED` (`events_outbox` + redacted `audit_logs`)
- **Table Owned:** `MASTER_DB.platform_superadmin_profiles` (reads/updates `users` via local parameterized SQL — zero cross-role imports)
