# Trainer Account Security — Backend Contract

## Frozen HTTP Endpoints (`/api/v1/trainer/trainer_profile`)

### 1. `GET /api/v1/trainer/trainer_profile/security`
- **Auth:** Bearer JWT (`@Roles(UserRole.TRAINER)`)
- **Rate Limit:** `RATE_LIMIT_TIERS.AUTHENTICATED_READ`
- **Query Params:** `format?: 'json' | 'rag'` (default `'json'`)
- **200 OK (JSON):**
  ```json
  {
    "success": true,
    "message": "Security posture loaded.",
    "data": {
      "id": "22222222-2222-4222-8222-222222222222",
      "email": "trainer@example.com",
      "mfaEnabled": false,
      "accountActive": true,
      "activeSessionCount": 2,
      "passwordLastUpdatedAt": "2026-12-28T10:00:00.000Z"
    },
    "requestId": "550e8400-e29b-41d4-a716-446655440020"
  }
  ```
- **200 OK (`?format=rag`):** `Content-Type: text/markdown; charset=utf-8` (email masked as `t***@example.com`, zero secrets/hashes).
- **Errors:** `401 TRAINER_SECURITY.AUTH.REQUIRED`, `403 TENANT.CONTEXT.MISSING`, `404 TRAINER_SECURITY.ACCOUNT.NOT_FOUND`.
- **Ownership Note:** Frontend `account_security` currently calls `GET /trainer/profile` (served 1:1 by sibling `account-personal-profile` at `GET /api/v1/trainer/profile`). This leaf exposes `/security` separately to avoid route collision while providing posture telemetry and Rule 117 RAG projection.

### 2. `PATCH /api/v1/trainer/trainer_profile/password`
- **Auth:** Bearer JWT (`@Roles(UserRole.TRAINER)`)
- **Rate Limit:** `RATE_LIMIT_TIERS.AUTHENTICATED_WRITE`
- **Required Header:** `Idempotency-Key` (or `X-Idempotency-Key`), RFC-4122 UUIDv4
- **Request Body:**
  ```json
  {
    "currentPassword": "OldPassword!123",
    "newPassword": "NewStrongPassword!456"
  }
  ```
  - `currentPassword`: string (`min: 1`, `max: 128`)
  - `newPassword`: string (`min: 8`, `max: 128`)
  - `confirmPassword` (optional): string (`min: 8`, `max: 128`); verified equal to `newPassword` when supplied
- **200 OK (strictly `data: null` matching FE `TrainerAccountSecurityTrainerPasswordResponseSchema`):**
  ```json
  {
    "success": true,
    "message": "Password updated.",
    "data": null,
    "requestId": "550e8400-e29b-41d4-a716-446655440099"
  }
  ```
  - Replay header: `X-Cache: IDEMPOTENCY_HIT`
- **Errors:**
  - `400 VALIDATION.DTO.FAILED` (FE MSW uses `422` — documented `CONTRACT_CONFLICT` per Rule 98)
  - `400 TRAINER_SECURITY.PASSWORD.MISMATCH`
  - `400 TRAINER_SECURITY.PASSWORD.UNCHANGED`
  - `401 TRAINER_SECURITY.AUTH.REQUIRED`
  - `401 TRAINER_SECURITY.PASSWORD.CURRENT_INVALID`
  - `403 TENANT.CONTEXT.MISSING`
  - `404 TRAINER_SECURITY.ACCOUNT.NOT_FOUND`
  - `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`

## Emitted Domain Events (Transactional Outbox -> Redis Streams)

### `TRAINER_SECURITY.PASSWORD.UPDATED` (v1)
```json
{
  "eventId": "uuid-v4",
  "eventName": "TRAINER_SECURITY.PASSWORD.UPDATED",
  "eventVersion": 1,
  "tenantScope": { "gymId": "uuid", "branchId": "uuid | null" },
  "aggregateId": "trainer-user-uuid",
  "occurredAt": "2026-12-28T10:00:00.000Z",
  "correlationId": "request-uuid",
  "payload": {
    "userId": "trainer-user-uuid",
    "revokedOtherSessions": 1
  }
}
```
- **Redaction Guarantee:** Zero plaintext passwords, salts, hashes, refresh tokens, or raw emails in event payload or `audit_logs`.
