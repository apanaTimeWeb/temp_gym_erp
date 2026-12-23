# communication-broadcasts-campaigns — Backend Contract Matrix

| FE API Operation | Method | Path | FE Schema | Backend Status |
| --- | --- | --- | --- | --- |
| `fetchBroadcasts` | `GET` | `/superadmin/broadcasts` | `BroadcastResponseSchema[]` | 1:1 Verified |
| `fetchTenants` | `GET` | `/superadmin/broadcasts/tenants` | `SuperadminCommunicationBroadcastsTenantSchema[]` | 1:1 Verified (PII-free) |
| `fetchRecipientCount` | `GET` | `/superadmin/broadcasts/recipient-count` | `{ count: number }` | 1:1 Verified |
| `createBroadcast` | `POST` | `/superadmin/broadcasts` | `BroadcastResponseSchema` | 1:1 Verified (`@Idempotent`) |
| `updateBroadcast` | `PATCH` | `/superadmin/broadcasts/:id` | `BroadcastResponseSchema` | 1:1 Verified (`@Idempotent`) |
| `deleteBroadcast` | `DELETE` | `/superadmin/broadcasts/:id` | `z.object({}).passthrough()` | 1:1 Verified (`data: {}`) |
| `deliverBroadcastToRecipient` | `POST` | `/superadmin/broadcasts/:id/deliveries/:recipientId` | `SuperadminBroadcastDeliveryResultSchema` | 1:1 Truthful (`PENDING` + outbox) |
