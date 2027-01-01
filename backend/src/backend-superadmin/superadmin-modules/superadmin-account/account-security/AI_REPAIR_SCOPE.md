# AI Repair Scope — `superadmin-account/account-security`

- **Autonomous Unit:** `backend/src/backend-superadmin/superadmin-modules/superadmin-account/account-security/`
- **Allowed Edits:** Files strictly inside this folder plus host registration entries only when endpoints or events change.
- **Forbidden Edits:** Sibling `account-profile-overview/`, `superadmin-gyms/`, `superadmin-team/`, `backend-auth/`, `backend-public/`, `src/core/` business logic.
- **Owned Tables:** None (reuses `users`, `auth_user_tenant_memberships`, `auth_device_sessions`, `auth_refresh_tokens`, `auth_push_devices`, and `platform_superadmin_profiles` strictly via local parameterized SQL — Rule 39A).
- **Standalone Test:** `npm test -- superadmin-account-security --runInBand`
