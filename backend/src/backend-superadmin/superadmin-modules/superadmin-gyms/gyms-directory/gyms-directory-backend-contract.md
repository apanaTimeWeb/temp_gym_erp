# gyms-directory — API & Event Contract

- Routes: `/api/v1/superadmin/gyms` (`GET`, `POST`, `/stats`, `/export`, `/provision`, `/:gymId` `GET`/`PATCH`/`DELETE`, `/:gymId/status`, `/:gymId/impersonate`).
- Role: `SUPERADMIN`.
- Tables Owned: `platform_gyms`, `platform_gym_lifecycle_events` (+ `FK_auth_utm_plat_gyms_gym_id`).
- Events: `SUPERADMIN.GYM.{CREATED,UPDATED,STATUS_CHANGED,PROVISION_TRANSITIONED,DELETED}`.
