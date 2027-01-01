# AI Repair Scope — `admin-profile/profile-overview`

- **Unit:** 38 (`1/1` complete domain `admin-profile`)
- **Role / Domain / Submodule:** `admin` / `admin-profile` / `profile-overview`
- **Owned Routes (3):**
  - `GET /api/v1/admin/adminProfile/fetchProfile` (`?format=json|rag`, PII-masked in RAG)
  - `POST /api/v1/admin/adminProfile/updateProfile` (`Idempotency-Key` required)
  - `POST /api/v1/admin/adminProfile/updatePassword` (`Idempotency-Key` required, returns `data: null`)
- **Owned Tables:** NONE (`0` duplicate migrations; authoritative `MASTER_DB.{users,auth_user_tenant_memberships,auth_device_sessions,auth_refresh_tokens,auth_push_devices,events_outbox,audit_logs}` + read-only `TENANT_DB.branches`)
- **Core Infra Slots (`6/7`):** `TenantContextService`, `MasterDataSourceProvider`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`
- **Emitted Events:** `ADMIN.PROFILE.UPDATED`, `ADMIN.PROFILE.PASSWORD_UPDATED`
- **Sibling Imports:** NONE
- **Exclusions:** Zero frontend edits/testing, zero Selenium, zero backend E2E or HTTP API testing, zero production DB ops.
