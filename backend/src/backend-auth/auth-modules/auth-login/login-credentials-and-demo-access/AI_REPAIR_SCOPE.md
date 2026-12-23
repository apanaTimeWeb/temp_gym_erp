# AI_REPAIR_SCOPE — login-credentials-and-demo-access

- **Role:** `auth`
- **Domain:** `auth-login`
- **Sub-Module:** `login-credentials-and-demo-access`
- **Database Target:** `MASTER_DB` (`users`, `auth_user_tenant_memberships`)
- **Editable Boundary:** Strictly files inside `backend/src/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/`.
- **Forbidden Touches:** Sibling sub-modules (`auth-session`, `auth-logout`), `src/core/` without RFC.
- **External Dependency Budget:** `7 / 7` (`contracts/required-core-contracts.json`).
- **Verification Command:** `npm test -- auth-login-orchestrator --runInBand`
