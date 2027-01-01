# AI Repair Scope — `superadmin-account/account-profile-overview`

- **Autonomous Unit:** `backend/src/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/`
- **Allowed Edits:** Files strictly inside this folder plus host registration entries only when endpoints, events, entities, or migrations change.
- **Forbidden Edits:** Sibling `account-security/`, `superadmin-gyms/`, `superadmin-team/`, `backend-auth/`, `backend-public/`, `src/core/` business logic.
- **Owned Table:** `MASTER_DB.platform_superadmin_profiles` (never duplicate `users` ownership).
- **Standalone Test:** `npm test -- superadmin-account-profile-overview --runInBand`
