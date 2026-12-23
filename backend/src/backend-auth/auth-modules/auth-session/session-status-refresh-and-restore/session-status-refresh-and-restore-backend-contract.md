# session-status-refresh-and-restore — API & Event Contract

- `GET /api/v1/auth/me` -> `{ id, name, email, role, tenantId? }`
- `POST /api/v1/auth/refresh` -> `{ accessToken, refreshToken }` (reuse revokes session)
- `POST /api/v1/auth/set-cookie` & `set_cookie` -> `410 Gone`
- Event: `AUTH.REFRESH.REUSE_DETECTED`
- Tables Owned: `auth_device_sessions`, `auth_refresh_tokens`, `auth_push_devices`
