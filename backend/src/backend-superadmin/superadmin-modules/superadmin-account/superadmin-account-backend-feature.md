# superadmin-account — Domain Master Feature Doc

- **Role:** `backend-superadmin`
- **Database:** `MASTER_DB` (`PLATFORM_SCOPED`)
- **Sub-Modules:**
  - `account-profile-overview/` — **IMPLEMENTED** (`GET/PATCH /api/v1/superadmin/profile`, `POST /api/v1/superadmin/export-data`, owns `platform_superadmin_profiles`)
  - `account-security/` — **IMPLEMENTED** (`PATCH /api/v1/superadmin/profile/password`, `PATCH /api/v1/superadmin/profile/2fa`; zero new tables, local parameterized SQL)
- **Domain Quarantine:** Pure aggregator (`superadmin-account.module.ts`), zero business logic, zero unnecessary `exports`.
