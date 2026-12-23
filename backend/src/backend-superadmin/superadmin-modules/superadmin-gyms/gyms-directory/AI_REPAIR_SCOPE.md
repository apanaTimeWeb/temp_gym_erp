# AI_REPAIR_SCOPE — gyms-directory

- **Role:** `superadmin`
- **Domain:** `superadmin-gyms`
- **Sub-Module:** `gyms-directory`
- **Database Target:** `MASTER_DB` (`platform_gyms`, `platform_gym_lifecycle_events` + deferred FK on `auth_user_tenant_memberships`)
- **Editable Boundary:** Strictly `backend/src/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/`.
- **Forbidden Touches:** Sibling `gyms-detail`, other domains, `src/core/` without RFC.
- **External Dependency Budget:** `7 / 7`.
- **Verification Command:** `npm test -- superadmin-gyms-orchestrator --runInBand`
