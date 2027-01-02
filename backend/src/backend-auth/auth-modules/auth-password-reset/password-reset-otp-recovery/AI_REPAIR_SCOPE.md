# AI Repair Scope — `auth-password-reset/password-reset-otp-recovery`

- **Writable Scope:** `backend/src/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/**`
- **Role / Plane:** `auth` / `MASTER_DB` (`PLATFORM_SCOPED`)
- **HTTP Base Path:** `/api/v1/auth/password-reset`
- **Endpoints:**
  - `POST /api/v1/auth/password-reset/request`
  - `POST /api/v1/auth/password-reset/verify`
  - `POST /api/v1/auth/password-reset/confirm`
- **Owned Table:** `MASTER_DB.auth_password_reset_challenges`
- **Migration:** `1766503000000-AuthPasswordReset-CreateChallengesTable.ts`
- **Emitted Event:** `AUTH.PASSWORD.RESET_COMPLETED` (via `events_outbox`)
- **External Dependency Budget:** `7 / 7` (`ApiResponse`, `AppConfigService`, `TenantContext`, `UnitOfWorkService`, `MasterDataSourceProvider`, `EmailDeliveryService`, `RateLimitGuard`)
- **Forbidden:** Sibling imports (`auth-login`, `auth-session`, `auth-logout`), RAM-only OTP `Map`, email-existence enumeration via `transport` field, synthetic `Date.now()` `requestId`, sending SMTP inside DB transaction.
