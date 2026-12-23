# AI_REPAIR_SCOPE — session-ghost-restoration

- **Role:** `auth`
- **Domain:** `auth-session`
- **Sub-Module:** `session-ghost-restoration`
- **Database Target:** NONE in Wave 1 (`STUB_WAVE_2_PENDING`)
- **Editable Boundary:** Strictly files inside `backend/src/backend-auth/auth-modules/auth-session/session-ghost-restoration/`.
- **Forbidden Touches:** Sibling sub-modules or silently omitting `X-Stub-Response: true` (`Rule 81`).
- **External Dependency Budget:** `3 / 7`.
- **Verification Command:** `npm test -- auth-ghost-orchestrator --runInBand`
