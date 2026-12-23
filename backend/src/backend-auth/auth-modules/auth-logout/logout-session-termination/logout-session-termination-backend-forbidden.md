# logout-session-termination — Forbidden Violations

## 1. Sibling Sub-Module Isolation Violations (P0 Architecture Failure)
- Importing `auth-session` entities, repositories, or services.

## 2. Shared Folder & DRY Violations (P0 Architecture Failure)
- Creating duplicate migrations or ORM entities for session tables (`Rule 39A`).
- Creating `common/`, `shared/`, or barrel `index.ts` files (`Rule 84`).

## 3. Multi-Tenancy & Security Violations (P0 Security Failure)
- Decoding JWTs without signature verification (`jwtService.decode`).
- Skipping `auth_push_devices` deactivation or `events_outbox` emission on active revocation.
- Emitting `statusCode` on 2xx responses (breaks `AuthBackendLogoutResponseSchema`).
