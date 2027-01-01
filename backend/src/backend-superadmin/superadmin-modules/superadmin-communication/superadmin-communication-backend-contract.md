# superadmin-communication — Master Domain Contract

Active submodules mounted in `SuperadminCommunicationModule` (**3/3 complete**):
- `communication-broadcasts-campaigns/` (`/api/v1/superadmin/broadcasts` — 7 endpoints, `SUPERADMIN.BROADCAST.*` outbox events).
- `communication-messaging-center/` (`/api/v1/superadmin/messaging` — 3 endpoints, `SUPERADMIN.MESSAGE.QUEUED` outbox event).
- `communication-notifications/` (`/api/v1/superadmin/messaging/notifications` — 3 endpoints, `SUPERADMIN.NOTIFICATION.{READ,READ_ALL}` outbox events).
