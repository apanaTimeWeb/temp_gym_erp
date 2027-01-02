# Domain Feature Doc — `auth-password-reset`

- **Role / Plane:** `auth` / `MASTER_DB` (`PLATFORM_SCOPED`)
- **Aggregator Module:** `AuthPasswordResetModule` (`auth-password-reset.module.ts`)
- **Child Submodules:** `password-reset-otp-recovery/`
- **Quarantine:** Pure aggregator; zero business logic, DTOs, services, or entities in domain root.
