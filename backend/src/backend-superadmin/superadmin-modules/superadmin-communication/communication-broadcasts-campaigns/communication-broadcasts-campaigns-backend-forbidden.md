# communication-broadcasts-campaigns — Forbidden Invariants & Anti-Patterns

1. **Never return `deliveryStatus: 'DELIVERED'` or synthesize `deliveredAt` in `POST /:id/deliveries/:recipientId` without confirmed worker delivery.**
   Consequence: Operators believe SMS/WhatsApp/email alerts reached gyms when no external dispatch occurred, violating customer trust and audit accuracy.
   Rule: `Rule 113` (Capability-Truth Delivery Rule).

2. **Never expose `ownerName` or `phone` PII from `GET /superadmin/broadcasts/tenants`.**
   Consequence: Unnecessary PII leakage inside selector payloads expands data-breach surface and violates GDPR minimization (both fields are optional in FE Zod schema).
   Rule: `Rule 35` (GDPR & Data Privacy by Design).

3. **Never return `data: null` from `DELETE /superadmin/broadcasts/:id`.**
   Consequence: FE `SuperadminCommunicationBroadcastsEmptyResponseSchema` (`z.object({}).passthrough()`) fails runtime response validation and breaks deletion confirmation.
   Rule: `Rule 82A` (Complete UI Data Contract).

4. **Never rewrite applied migration `1766477620000-SuperadminBroadcasts-CreateBroadcastTables.ts`.**
   Consequence: Existing deployed/verified databases diverge silently from migration history and fail schema upgrades. Always ship additive forward migrations (e.g., `1766478640000`).
   Rule: `Rule 24` (Database Migrations & Backward Compatibility).

5. **Never import sibling submodules (`communication-messaging-center`, `communication-notifications`, `gyms-directory`) or add `exports:` to this module.**
   Consequence: Creates hidden DI coupling that breaks autonomous ZIP portability and causes cross-submodule regression blasts.
   Rule: `Rule 0A.2` & `Rule 0I` (Sibling Isolation Firewall).

6. **Never drop the `FOR UPDATE` row lock or `ON CONFLICT ... DO NOTHING` guard in `queueDelivery()`.**
   Consequence: Concurrent retries enqueue duplicate delivery rows and double-emit `SUPERADMIN.BROADCAST.DELIVERY_REQUESTED` outbox events.
   Rule: `Rule 41` (Transaction Locks & Race Condition Prevention) & `Rule 103` (Idempotency).

7. **Never pass raw `scheduledDate: ""` directly into `@IsISO8601()` or interpolate user search/status strings into SQL.**
   Consequence: Valid draft forms fail with `400 Bad Request`, or unescaped `ILIKE` / dynamic SQL opens wildcard DoS / SQL injection vectors.
   Rule: `Rule 46` (Input Sanitization) & `Rule 92` (Query Safety).
