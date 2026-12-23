# AI_REPAIR_SCOPE — audit-compliance-global-audit-overview

- **Submodule Path:** `backend/src/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/`
- **Role / Domain:** `superadmin` / `superadmin-audit-compliance`
- **Owned Endpoint:** `GET /api/v1/superadmin/audit-logs` (`?format=rag` supported, IP/email-free)
- **Database Placement:** `MASTER_DB` (immutable read-only over `audit_logs` + `users` `full_name` + `platform_gyms`; zero owned DDL)
- **Core Dependency Slots:** `4 / 7` (`ApiResponse`, `TenantContext`, `RolesGuard`, `RateLimitGuard`)
- **Cross-Sibling Imports:** `0` (strict Rule 0A.2 isolation; `exports:` empty)
- **Non-Owned HTTP Contract Consumed by FE Leaf:**
  - `POST /api/v1/superadmin/export-data` — owned by `superadmin-account/account-profile-overview` (live Unit 01; FE `url_config.ts` aligned from `/export-data` to `/superadmin/export-data`)
