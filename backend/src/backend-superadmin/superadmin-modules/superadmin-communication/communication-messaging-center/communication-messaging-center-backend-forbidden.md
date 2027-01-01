# communication-messaging-center — Forbidden Invariants & Anti-Patterns

1. **Never return `status: 'SENT'` or fabricate `sentAt` inside `POST /superadmin/messaging/messages` without external worker confirmation.**
   Consequence: Operators believe Email/SMS/WhatsApp reached a gym owner when no provider accepted the message.
   Rule: `Rule 113` (Capability-Truth Delivery Rule).

2. **Never select or return `platform_messages.recipient` (`owner_email`/`phone`) in HTTP JSON or `?format=rag` responses.**
   Consequence: Exposes raw tenant-owner contact PII unnecessarily (FE `TenantMessageSchema` excludes `recipient`).
   Rule: `Rule 35` (GDPR & Data Privacy by Design).

3. **Never rewrite applied migration `1766477680000-SuperadminMessages-CreateMessagesTable.ts`.**
   Consequence: Diverges deployed schema history from runner state. Add forward migrations (`1766478700000`) instead.
   Rule: `Rule 24` (Database Migrations & Backward Compatibility).

4. **Never log raw message `body`, email, or phone inside `audit_logs` or logger statements.**
   Consequence: Leaks sensitive tenant communication content into immutable logs. Store only metadata (`channel`, `status`, `subjectLength`).
   Rule: `Rule 14` & `Rule 30` (Logging & Audit Redaction).

5. **Never import sibling communication submodules (`communication-broadcasts-campaigns`, `communication-notifications`) or add `exports:`.**
   Consequence: Breaks autonomous sub-module ZIP portability and introduces hidden DI coupling.
   Rule: `Rule 0A.2` & `Rule 0I` (Sibling Isolation Firewall).

6. **Never interpolate `search`, `channel`, or date query strings directly into SQL.**
   Consequence: Opens SQL injection or wildcard DoS vectors. Bind parameters with `$N`, explicit enum casts, and `ESCAPE '\\'`.
   Rule: `Rule 92` (Query Safety).
