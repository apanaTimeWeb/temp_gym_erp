# AI_REPAIR_SCOPE — logout-session-termination

- **Role:** `auth`
- **Domain:** `auth-logout`
- **Sub-Module:** `logout-session-termination`
- **Database Target:** `MASTER_DB` (updates `auth_device_sessions`, `auth_refresh_tokens`, `auth_push_devices` via WET SQL — zero DDL owned)
- **Editable Boundary:** Strictly files inside `backend/src/backend-auth/auth-modules/auth-logout/logout-session-termination/`.
- **Forbidden Touches:** Sibling sub-modules (`auth-session`, `auth-login`), duplicate entity/migration definitions (`Rule 39A`).
- **External Dependency Budget:** `7 / 7` (`contracts/required-core-contracts.json`).
- **Verification Command:** `npm test -- auth-logout-orchestrator --runInBand`
