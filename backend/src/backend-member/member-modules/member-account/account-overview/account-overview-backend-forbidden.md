# Submodule Forbidden Rules — `account-overview`

1. **Missing tenant/soft-delete predicates forbidden (Rules 16, 21):** Every `JOIN` must bind `gym_id` and `deleted_at IS NULL`.
2. **Unlocked check-in race forbidden (Rule 22):** Always lock `members` row (`FOR UPDATE`) inside `UnitOfWork` before checking/inserting daily attendance.
3. **Synthetic `requestId` / raw status codes forbidden (Rules 9, 11):** Always propagate `TenantContextService.getRequestId()` and use `HttpStatus.*`.
4. **PII leak in RAG forbidden (Rule 117):** Mask `email` and `phone` in `mapMemberProfileToRag`.
5. **Audit/Outbox omission forbidden (Rules 8A.1, 30):** Emit redacted `audit_logs` and `events_outbox` on QR check-in and profile update.
