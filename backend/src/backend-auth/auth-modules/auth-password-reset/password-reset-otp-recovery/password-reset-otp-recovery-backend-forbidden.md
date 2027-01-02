# Submodule Forbidden Rules — `password-reset-otp-recovery`

1. **RAM-only state forbidden (Rules 03, 27):** Do not use in-memory `Map`/`Set` for OTP challenges or reset grants; persist strictly in `MASTER_DB.auth_password_reset_challenges`.
2. **Sibling coupling forbidden (Rule 0A.2):** Do not import `AuthLoginCryptoService` or any sibling auth service/repository/DTO.
3. **Account enumeration forbidden:** Do not vary `message` or `transport` based on whether an email exists.
4. **External IO inside TX forbidden (Rule 22):** Dispatch SMTP strictly after `UnitOfWork` commit.
5. **Synthetic requestId / raw status codes forbidden (Rules 9, 11):** Always propagate `TenantContextService.getRequestId()` and use `HttpStatus.*`.
6. **Plaintext secret storage forbidden (Rule 52):** Store only SHA-256 digests (`email_hash`, `otp_hash`, `reset_token_hash`) and scrypt password hashes.
