# Submodule Contract — `account-overview`

All endpoints require `@Roles(UserRole.MEMBER)` and bind strictly to `m.gym_id = JWT.gymId AND m.user_id = JWT.userId`.
Canonical envelope: `ApiSuccess<T>` / `ApiFailure` with real `requestId`. All 6 `GET` endpoints support `?format=rag` (`text/markdown; charset=utf-8`).

- **GET** `/api/v1/member/dashboard`
- **GET** `/api/v1/member/membership`
- **GET** `/api/v1/member/attendance`
- **GET** `/api/v1/member/bookings` *(preserves snake_case `calories_target`/`start_date`/`end_date` for FE `bookings_overview` parity until FE Unit 8)*
- **GET** `/api/v1/member/payments`
- **GET** `/api/v1/member/profile`
- **POST** `/api/v1/member/attendance/qr-checkin` *(naturally idempotent per member per branch local day; row-locked `FOR UPDATE`)*
- **PATCH** `/api/v1/member/profile` *(updates safe self-service fields only; emits redacted `audit_logs` + `events_outbox`)*
