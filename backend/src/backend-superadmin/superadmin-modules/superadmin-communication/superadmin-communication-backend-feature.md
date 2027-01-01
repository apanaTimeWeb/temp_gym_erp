# superadmin-communication — Domain Feature Overview

Pure aggregator domain (`SuperadminCommunicationModule`, **3/3 submodules active**):

- `communication-broadcasts-campaigns/` (`Unit 15`): Active — Platform broadcast campaigns CRUD, PII-free tenant picker, live active recipient count, and truthful `PENDING` delivery queueing (`/api/v1/superadmin/broadcasts`).
- `communication-messaging-center/` (`Unit 16`): Active — Direct platform-to-tenant message history, PII-free tenant picker, and truthful `QUEUED` message queueing (`/api/v1/superadmin/messaging`).
- `communication-notifications/` (`Unit 17`): Active — Per-user platform notifications inbox with strict `actor.userId` cross-user `404` isolation and idempotent `read-all` / `:id/read` transitions (`/api/v1/superadmin/messaging/notifications`).
