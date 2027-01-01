# communication-notifications — Forbidden Invariants & Anti-Patterns

1. **Never query or mutate `platform_notifications` without filtering `"user_id" = actor.userId AND "deleted_at" IS NULL`.**
   Consequence: Exposes or mutates another Superadmin's private alerts (broken access control / cross-user IDOR).
   Rule: `Rule 111` & `Rule 29` (Persistent Notification Ownership & Soft-Delete Filtering).

2. **Never declare `@Patch(':id/read')` before `@Patch('read-all')` inside `SuperadminNotificationsCommandController`.**
   Consequence: Express/NestJS matches `read-all` against `:id` and fails `ParseUUIDPipe` with `400 Bad Request`.
   Rule: `Rule 48` & `Rule 82` (Deterministic Static Route Precedence).

3. **Never return `403` when a notification ID belongs to another user; always return `404 Not Found`.**
   Consequence: Creates an ID-existence oracle leaking which notification UUIDs belong to other users.
   Rule: `Rule 35` & `Rule 111` (Zero Cross-User Existence Leakage).

4. **Never rewrite applied migration `1766477740000-SuperadminNotifications-CreateNotificationsTable.ts`.**
   Consequence: Diverges deployed schema history from migration runner state. Add forward migrations (`1766478760000`) instead.
   Rule: `Rule 24` (Database Migrations & Backward Compatibility).

5. **Never log raw notification `title`/`body` or expose `user_id` in API JSON, `?format=rag`, or `audit_logs`.**
   Consequence: Leaks user-targeted alert content or internal actor identifiers into logs and read projections.
   Rule: `Rule 14`, `Rule 30` & `Rule 35` (Audit Redaction & Data Privacy).

6. **Never import sibling communication submodules (`communication-broadcasts-campaigns`, `communication-messaging-center`) or add `exports:`.**
   Consequence: Breaks autonomous sub-module ZIP portability and introduces hidden DI coupling.
   Rule: `Rule 0A.2` & `Rule 0I` (Sibling Isolation Firewall).
