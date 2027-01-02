---
submodule: password-reset-otp-recovery
role: auth
domain: auth-password-reset
db_plane: MASTER_DB
tenancy_scope: PLATFORM_SCOPED
api_base: /api/v1/auth/password-reset
status: repaired_unit_1
version: 1.0.0
---

# `password-reset-otp-recovery` — Backend Feature Specification (22 Sections)

## 1. Identity & Purpose
Self-service 3-step OTP password recovery (`request` → `verify` → `confirm`) backed durably by PostgreSQL `MASTER_DB.auth_password_reset_challenges`.

## 2. 1:1 Frontend Pairing
Pairs with `frontend/src/app/frontend_auth/auth_password_reset` (FE Unit 4).

## 3. Role & Plane Purity
Runs strictly on `auth` / `MASTER_DB` (`PLATFORM_SCOPED`). Never touches tenant databases.

## 4. Endpoints & Verbs
- `POST /api/v1/auth/password-reset/request`
- `POST /api/v1/auth/password-reset/verify`
- `POST /api/v1/auth/password-reset/confirm`

## 5. Authentication & Rate Limiting
All 3 endpoints are `@Public()` and protected by `RATE_LIMIT_TIERS.PUBLIC_AUTH`.

## 6. DTO Validation
Uses `class-validator` / `class-transformer` with trim/lowercase email, `/^\d{6}$/` OTP, token length 32..128, password length 8..128.

## 7. Response Envelope & Request Correlation
Returns canonical `ApiSuccess<T>` / `ApiFailure` with real `requestId` from `TenantContextService`.

## 8. Durable Persistence Schema
Owns `MASTER_DB.auth_password_reset_challenges` (`user_id` FK `ON DELETE CASCADE`, `email_hash`, `otp_hash`, `reset_token_hash`, `attempts >= 0`, `expires_at`, `consumed_at`, soft-delete timestamps).

## 9. Migrations
`1766503000000-AuthPasswordReset-CreateChallengesTable.ts` (additive, reversible, registered in `master-runtime-migrations.registry.ts`).

## 10. Transactions & Concurrency
Uses `UnitOfWorkService` with `SELECT ... FOR UPDATE` row locking and conditional `UPDATE ... RETURNING`. SMTP delivery runs strictly after commit (Rule 22).

## 11. Security & Cryptography
Local `AuthPasswordResetCryptoService` using scrypt (matches login format) + SHA-256 digests + `timingSafeEqual`. Never stores plaintext OTPs, emails, or reset tokens.

## 12. Anti-Enumeration Guarantee
`request` returns identical `message` and config-derived `transport` whether the email exists or not.

## 13. Session, Refresh & Push Revocation
`confirm` atomically revokes `auth_device_sessions`, rotates unrotated `auth_refresh_tokens`, and deactivates `auth_push_devices`.

## 14. Domain Events & Audit Logs
Inserts `events_outbox` (`AUTH.PASSWORD.RESET_COMPLETED`) and redacted `audit_logs` inside the confirm transaction.

## 15. Localization (EN/HI)
Co-located `otp-recovery-locales/{en,hi}/auth-password-reset-{errors,messages}.json`.

## 16. Idempotency & Replay Safety
All steps use durable DB single-use / superseding guards; `confirm` replay fails closed with `AUTH.RESET.TOKEN_INVALID`.

## 17. File Ceiling & Rule 75 Compliance
All files sit strictly under Rule 75 line limits (zero exceptions required).

## 18. Isolation & Sibling Firewall
Zero sibling imports; `required-core-contracts.json` uses 7/7 host contract slots.

## 19. Error Handling
Typed custom exceptions (`AuthPasswordResetOtpInvalidException`, `AuthPasswordResetTokenInvalidException`) using `HttpStatus.*` and `ERROR_CATEGORIES`.

## 20. Standalone Harness & Fixtures
8-state catalog (`ACTIVE`, `EMPTY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVER_500`, `TIMEOUT`) in `otp-recovery-tests/{fixtures,harness}/`.

## 21. Portability
Verified isolated via `contracts/core-contracts.stub.ts` and `contracts/required-core-contracts.json`.

## 22. Deliverables & Verification Status
Source code, migration, registry wiring, EN/HI locales, 8-state harness, and unit tests created. Live DB migration + endpoint verification executed separately after build.
