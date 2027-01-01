# AI_REPAIR_SCOPE — gyms-detail

- **Role:** `superadmin`
- **Domain:** `superadmin-gyms`
- **Sub-Module:** `gyms-detail`
- **Database Target:** `MASTER_DB` (read-only WET SQL on `platform_gyms` & `platform_gym_lifecycle_events` — zero DDL owned)
- **Editable Boundary:** Strictly `backend/src/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/`.
- **Forbidden Touches:** Importing `gyms-directory`, fabricating Wave 2B/2C billing/support metrics.
- **External Dependency Budget:** `4 / 7`.
- **Verification Command:** `npm test -- superadmin-gyms-detail-orchestrator --runInBand`
