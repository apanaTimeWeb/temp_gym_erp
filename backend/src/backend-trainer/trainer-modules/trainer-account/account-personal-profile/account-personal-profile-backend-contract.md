# Trainer Account Personal Profile — Frozen API & Event Contract

## Public HTTP Endpoints (Role: `UserRole.TRAINER`)

### 1. `GET /api/v1/trainer/profile`
- **Headers:** `Authorization: Bearer <jwt>` (or `gymsmart_token` HttpOnly cookie), optional `Accept-Language: en|hi`
- **Query Params:** `format?: 'json' | 'rag'` (default `'json'`)
- **Success Response (`200 OK`, JSON):**
  ```json
  {
    "success": true,
    "message": "Trainer profile loaded successfully.",
    "requestId": "550e8400-e29b-41d4-a716-446655440000",
    "data": {
      "id": "11111111-1111-4111-8111-111111111111",
      "name": "Michael Trainer",
      "email": "trainer@example.com",
      "phone": "+919876543210",
      "role": "TRAINER",
      "specialization": ["Strength & Conditioning"],
      "joinedAt": "2024-01-15",
      "avatarInitial": "MT",
      "certifications": ["ACE Certified Personal Trainer"],
      "specialties": ["Strength & Conditioning"],
      "bio": "Strength coach.",
      "experienceYears": 6,
      "languagesSpoken": ["English", "Hindi"],
      "bankDetails": {
        "bankName": "HDFC Bank",
        "accountNumber": "**********7890",
        "ifscCode": "HDFC0001234",
        "accountHolderName": "Michael Trainer",
        "upiId": "mi***@oksbi"
      },
      "bankName": "HDFC Bank",
      "accountNumber": "**********7890",
      "ifscCode": "HDFC0001234",
      "accountHolderName": "Michael Trainer",
      "upiId": "mi***@oksbi"
    }
  }
  ```
- **RAG Response (`200 OK`, `?format=rag`):** `Content-Type: text/markdown; charset=utf-8` (email, phone, and payout masked).
- **Errors:** `401 TRAINER_PROFILE.AUTH.UNAUTHENTICATED`, `403 TENANT.CONTEXT.MISSING` / `AUTH.ROLE.FORBIDDEN`, `404 TRAINER_PROFILE.ACCOUNT.NOT_FOUND`.

### 2. `PATCH /api/v1/trainer/profile`
- **Headers:** `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (or `X-Idempotency-Key`)
- **Request Body:** Partial or full `UpdateTrainerAccountPersonalProfileDto` (`name?`, `phone?`, `specialization?`, `bio?`, `experienceYears?`, `bankName?`, `accountNumber?`, `ifscCode?`, `accountHolderName?`, `upiId?`). Masked payout echoes containing `*` preserve stored ciphertext.
- **Success Response (`200 OK`):** Same canonical envelope as `GET`. Exact idempotency replay sets `X-Cache: IDEMPOTENCY_HIT`.
- **Errors:** `400 VALIDATION.DTO.FAILED`, `400 TRAINER_PROFILE.ACCOUNT.INVALID_PHONE`, `400 TRAINER_PROFILE.ACCOUNT.INVALID_IFSC`, `400 IDEMPOTENCY.KEY.REQUIRED|INVALID`, `401`, `403`, `404`, `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH|IN_PROGRESS`.

## Emitted Domain Events (Transactional Outbox → Redis Streams)
### `TRAINER_PROFILE.ACCOUNT.UPDATED`
```json
{
  "eventId": "uuid-v4",
  "eventName": "TRAINER_PROFILE.ACCOUNT.UPDATED",
  "eventVersion": 1,
  "tenantScope": { "gymId": "uuid", "branchId": "uuid" },
  "aggregateId": "staff-uuid",
  "occurredAt": "2026-12-28T10:30:00.000Z",
  "correlationId": "request-uuid",
  "payload": {
    "staffId": "staff-uuid",
    "userId": "user-uuid",
    "fieldsChanged": ["name", "bio"],
    "bankAccountUpdated": false,
    "upiIdUpdated": false
  }
}
```
