# AI_REPAIR_SCOPE — session-status-refresh-and-restore

- **Role:** `auth`
- **Domain:** `auth-session`
- **Sub-Module:** `session-status-refresh-and-restore`
- **Database Target:** `MASTER_DB` (`auth_device_sessions`, `auth_refresh_tokens`, `auth_push_devices`)
- **Editable Boundary:** Strictly files inside `backend/src/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/`.
- **Forbidden Touches:** Sibling sub-modules (`session-ghost-restoration`, `auth-login`, `auth-logout`), `src/core/` without RFC.
- **External Dependency Budget:** `6 / 7` (`contracts/required-core-contracts.json`).
- **Verification Command:** `npm test -- auth-session-orchestrator --runInBand`
