# superadmin-communication — Domain Dependencies

| Submodule | Owned Tables (`MASTER_DB`) | Authorized Read-Only Same-DB Tables | Events |
| --- | --- | --- | --- |
| `communication-broadcasts-campaigns` | `platform_broadcasts`, `platform_broadcast_deliveries` | `platform_gyms` (PII-free picker, count, UUID check), `events_outbox`, `audit_logs` | `SUPERADMIN.BROADCAST.{CREATED,UPDATED,DELETED,DELIVERY_REQUESTED}` |
| `communication-messaging-center` | `platform_messages` | `platform_gyms` (PII-free picker, internal contact lookup), `events_outbox`, `audit_logs` | `SUPERADMIN.MESSAGE.QUEUED` |
| `communication-notifications` | `platform_notifications` | `users` (FK target only), `events_outbox`, `audit_logs` | `SUPERADMIN.NOTIFICATION.{READ,READ_ALL}` |
