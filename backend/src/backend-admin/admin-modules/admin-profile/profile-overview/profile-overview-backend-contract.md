# Backend Contract — `admin-profile/profile-overview`

## Endpoints
1. **`GET /api/v1/admin/adminProfile/fetchProfile`** (`TIER_2_STANDARD_CRUD`, `200ms`, `idempotencyRequired: false`, supports masked `?format=rag`)
   - Returns `ApiSuccess<AdminProfileDataView>` (`id`, `name`, `email`, `phone`, `role`, `branchName`, `joinedAt`, `avatarInitial`)
2. **`POST /api/v1/admin/adminProfile/updateProfile`** (`TIER_2_STANDARD_CRUD`, `200ms`, `idempotencyRequired: true`)
   - Body: `{ name: string (2..100), phone: string (7..20, 7..15 digits) }`
   - Header: `Idempotency-Key: <uuid-v4>`
   - Returns `ApiSuccess<AdminProfileDataView>`
3. **`POST /api/v1/admin/adminProfile/updatePassword`** (`TIER_2_STANDARD_CRUD`, `200ms`, `idempotencyRequired: true`)
   - Body: `{ currentPassword: string, newPassword: string (8..128), confirmPassword: string (8..128) }`
   - Header: `Idempotency-Key: <uuid-v4>`
   - Returns `ApiSuccess<null>` (`data: null`) and revokes all other active device sessions.
