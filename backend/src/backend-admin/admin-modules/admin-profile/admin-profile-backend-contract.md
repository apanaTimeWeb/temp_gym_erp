# Domain Contract: `admin-profile`
- Mounts `ProfileOverviewModule`:
  - `GET /api/v1/admin/adminProfile/fetchProfile`
  - `POST /api/v1/admin/adminProfile/updateProfile` (`Idempotency-Key`)
  - `POST /api/v1/admin/adminProfile/updatePassword` (`Idempotency-Key`, `data: null`)
- Emits `ADMIN.PROFILE.{UPDATED,PASSWORD_UPDATED}`.
- All `1/1` `admin-profile` sub-modules are mounted and verified.
