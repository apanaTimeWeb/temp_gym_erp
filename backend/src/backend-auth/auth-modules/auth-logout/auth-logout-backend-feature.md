---
role: auth
domain: auth-logout
database: MASTER_DB
status: IMPLEMENTED_WAVE_1
version: 1.0.0
---

# auth-logout — Master Domain Backend Architecture

## 1. Domain Scope
Owns idempotent, signature-verified session termination (`POST /api/v1/auth/logout`), revoking `auth_device_sessions`, marking unrotated `auth_refresh_tokens`, deactivating `auth_push_devices`, and appending `AUTH.SESSION.REVOKED` to `events_outbox` + `audit_logs`.

## 2. Sub-Modules
- `logout-session-termination/` — zero duplicate entities/migrations (`Rule 39A`); WET parameterized SQL inside `AuthLogoutWriteRepository`.
