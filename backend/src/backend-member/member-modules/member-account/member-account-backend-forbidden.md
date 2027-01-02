# Domain Forbidden Rules — `member-account`

1. Never place controllers, services, DTOs, or repositories in the domain root or role root (Rule 0A.2).
2. Never join tenant tables without `gym_id` AND `deleted_at IS NULL` predicates (Rules 16, 21).
3. Never perform daily QR check-in outside a locked transaction (race condition).
4. Never emit synthetic `Date.now()` `requestId` or raw HTTP status numbers (Rules 9, 11).
5. Never expose raw phone/email PII in `?format=rag` projections (Rule 117).
