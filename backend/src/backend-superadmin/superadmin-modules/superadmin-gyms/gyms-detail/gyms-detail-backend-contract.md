# gyms-detail — Backend API Contract

Base path: `/api/v1/superadmin/gym-detail` (`JwtAuthGuard`, `RolesGuard(UserRole.SUPERADMIN)`).

## `GET /api/v1/superadmin/gym-detail/business-overview`

- **Query**: `gymId` (UUID, required), `format` (`json|rag`, default `json`).
- **Response (`200 OK`)**: `ApiSuccess<SuperadminGymDetailPayload>` (all monetary amounts in integer minor units; live `subscription`, `billing`, `usage`, `support`, `health`, and `activity`).
- **RAG (`?format=rag`)**: `text/markdown; charset=utf-8` PII-free summary (excludes owner name, email, phone, GST, address).
- **Errors**: `400` invalid `gymId`/format, `401` unauthenticated, `403` non-SUPERADMIN role, `404` missing or soft-deleted gym.
