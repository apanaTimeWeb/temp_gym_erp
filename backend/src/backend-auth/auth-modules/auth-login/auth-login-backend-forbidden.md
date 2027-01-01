# auth-login — Master Domain Forbidden Directives

1. **NO sibling imports (`Rule 0A.2`):** Do not import `auth-session` or `auth-logout` repositories/entities; write `auth_device_sessions` / `auth_refresh_tokens` via local parameterized SQL inside `AuthLoginWriteRepository`.
2. **NO plaintext passwords or raw refresh tokens (`Rules 35, 52`).**
3. **NO hardcoded secrets or `process.env` reads (`Rule 13`).**
4. **NO `statusCode` on 2xx responses (`Rule 28` + `AuthBackendLoginResponseSchema`).**
5. **NO `demo-login` enabled outside approved test flags (`Rule 0G-B`).**
