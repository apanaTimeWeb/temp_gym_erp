# AI_REPAIR_SCOPE — team-management

- **Role:** `superadmin`
- **Domain:** `superadmin-team`
- **Sub-Module:** `team-management`
- **Database Target:** `MASTER_DB` (`platform_roles`, `platform_permissions`, `platform_role_permissions`, `platform_team_alert_preferences`)
- **Editable Boundary:** Strictly `backend/src/backend-superadmin/superadmin-modules/superadmin-team/team-management/`.
- **Forbidden Touches:** Importing `backend-auth`, auto-seeding fake users (`Rule 0G-B`).
- **External Dependency Budget:** `5 / 7`.
- **Verification Command:** `npm test -- superadmin-team-orchestrator --runInBand`
