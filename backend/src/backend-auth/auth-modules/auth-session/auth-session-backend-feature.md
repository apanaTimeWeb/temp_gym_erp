---
role: auth
domain: auth-session
database: MASTER_DB
status: IMPLEMENTED_WAVE_1
version: 1.0.0
---

# auth-session — Master Domain Backend Architecture

## 1. Domain Scope
Owns active session identity lookup (`GET /api/v1/auth/me`), rotating refresh-token lifecycle with reuse breach containment (`POST /api/v1/auth/refresh`), permanently retired `set-cookie` routes (`410 Gone`), the documented stub `exit-ghost-login` route (`X-Stub-Response: true`), and authoritative `MASTER_DB` session tables (`auth_device_sessions`, `auth_refresh_tokens`, `auth_push_devices`).

## 2. Sub-Modules
- `session-status-refresh-and-restore/` — active session tables & rotation engine.
- `session-ghost-restoration/` — Wave 1 stub endpoint awaiting Wave 2 impersonation audit.
