---
role: auth
domain: auth-login
database: MASTER_DB
status: IMPLEMENTED_WAVE_1
version: 1.0.0
---

# auth-login — Master Domain Backend Architecture

## 1. Domain Scope
Owns credential sign-in (`POST /api/v1/auth/login`) and authoritative `MASTER_DB` identity tables (`users`, `auth_user_tenant_memberships`).

## 2. Sub-Modules
- `login-credentials-and-demo-access/` — scrypt credential authentication, Redis lockout, compact JWT issuance, hashed refresh-token persistence, outbox & audit emission.

## 3. Shared Invariants
- Zero plaintext passwords or raw refresh tokens stored (`scrypt` + 16-byte salt; SHA-256 token digest — Rules `35`, `52`).
- Forward FK `auth_user_tenant_memberships.gym_id -> platform_gyms.id` deferred to Wave 2 migration once `platform_gyms` exists.
