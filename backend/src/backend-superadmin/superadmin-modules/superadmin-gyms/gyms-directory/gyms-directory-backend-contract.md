# gyms-directory — API & Event Contract

- Routes: `/api/v1/superadmin/gyms` (`GET /`, `GET /plans`, `GET /stats`, `GET /export` [stub], `GET /:gymId`, `POST /`, `POST /provision`, `POST /:gymId/email`, `PATCH /:gymId`, `PATCH /:gymId/status`, `POST /:gymId/impersonate` [stub], `DELETE /:gymId`).
- Static Route Order: `GET /plans`, `GET /stats`, `GET /export` declared before `GET /:gymId`.
- Role: `SUPERADMIN` (`@ApiBearerAuth('jwt')`, explicit `@CurrentUser()` `401` guard).
- Tables Owned: `platform_gyms`, `platform_gym_lifecycle_events` (+ `FK_auth_utm_plat_gyms_gym_id`).
- Same-DB Read Join: `platform_saas_plans` (`is_active = true`, `deleted_at IS NULL`, `ANNUAL / 12`).
- Events Emitted: `SUPERADMIN.GYM.{CREATED,UPDATED,STATUS_CHANGED,OWNER_EMAIL_REQUESTED,PROVISION_TRANSITIONED,DELETED}`.
- Wire Parity: `SuperadminGymMapper.toWire()` omits null optional strings and emits `gstin` alongside `gstNumber`; `deleteGym` and `emailGymOwner` return `{}`.
