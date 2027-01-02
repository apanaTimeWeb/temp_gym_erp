# Submodule Contract — `password-reset-otp-recovery`

## 1. `POST /api/v1/auth/password-reset/request`
- **Body:** `{ email: string }` (trimmed/lowercased, valid email, max 254)
- **200 Response:** `{ success: true, message: string, data: { transport: 'smtp' | 'dev_sink' | 'none' }, requestId: string }`
- **Non-enumeration guarantee:** `message` and `transport` are derived strictly from server config, never email existence.

## 2. `POST /api/v1/auth/password-reset/verify`
- **Body:** `{ email: string, otpCode: string (/^\d{6}$/) }`
- **200 Response:** `{ success: true, message: string, data: { resetToken: string, expiresInSeconds: 600 }, requestId: string }`
- **400 Error:** `AUTH.RESET.OTP_INVALID` (missing, expired, exhausted at 5 attempts, or wrong code).

## 3. `POST /api/v1/auth/password-reset/confirm`
- **Body:** `{ email: string, resetToken: string (32..128), newPassword: string (8..128) }`
- **200 Response:** `{ success: true, message: string, data: null, requestId: string }`
- **400 Error:** `AUTH.RESET.TOKEN_INVALID` (missing, expired, consumed, or inactive user).
- **Side Effects (single TX):** consumes grant, updates `users.password_hash` (scrypt), revokes `auth_device_sessions`, rotates `auth_refresh_tokens`, deactivates `auth_push_devices`, appends `audit_logs` + `events_outbox` (`AUTH.PASSWORD.RESET_COMPLETED`).

## 4. Idempotency Classification (Rule 103)
- `request`: naturally idempotent (supersedes previous open challenge for user).
- `verify`: single-use atomic promotion (`otp_hash` cleared, `FOR UPDATE` + 5-attempt lockout).
- `confirm`: single-use atomic consumption (`WHERE consumed_at IS NULL AND expires_at > now() RETURNING "id"`). Header `Idempotency-Key` coordination deferred to FE Unit 4 (`frontend_auth/auth_password_reset`).
