# Manager Inquiries Pipeline — Forbidden Invariants & Anti-Patterns

1. **Never import sibling backend modules, services, repositories, or DTOs.**
   Consequence: Breaks autonomous sub-module ZIP portability and creates cascading regression risk across `backend-manager`.
   Rule: 0A.2, 0B, 0C, 84.

2. **Never accept `gymId` or `branchId` from request body, query params, or client headers.**
   Consequence: Enables cross-tenant and cross-branch data exposure (P0 security vulnerability). Always read from `TenantContextService` (verified JWT).
   Rule: 0G, 39.

3. **Never convert major-unit currency floats silently or fall back to hardcoded plan prices during lead conversion.**
   Consequence: Causes 100× overcharge/undercharge billing corruption and unbalanced financial journals. Compute `totalMinor` strictly from `membership_plans` and validate `paidAmountMinor` as an integer.
   Rule: 73, 109, 119.

4. **Never store plaintext Aadhaar numbers in `members`, `audit_logs`, `events_outbox`, or application logs.**
   Consequence: Severe PII breach violating privacy laws. Encrypt via `AesEncryptionService` (`AES-256-GCM`) and exclude from logs/events/audits.
   Rule: 14, 35, 53.

5. **Never bypass `IdempotencyService` or `UnitOfWorkService` on `POST`, `PATCH`, `DELETE`, or `POST /:id/convert`.**
   Consequence: Retries or races can duplicate inquiries, double-create members, double-charge payments, or leave orphaned `ledger_entries`.
   Rule: 8B, 41, 103, 119.

6. **Never concatenate raw query parameters into SQL `ORDER BY` or `WHERE` strings.**
   Consequence: SQL injection vulnerability. Always use `INQUIRY_SORT_COLUMN_MAP` and positional parameters `$1..$N`.
   Rule: 92.

7. **Never return raw ORM `InquiryEntity` objects or hardcoded numeric HTTP status codes.**
   Consequence: Leaks schema internals and risks auth/status typos. Always map via `toInquiryDomain` / `toInquiryWire` and use `HttpStatus.*`.
   Rule: 9, 89.
