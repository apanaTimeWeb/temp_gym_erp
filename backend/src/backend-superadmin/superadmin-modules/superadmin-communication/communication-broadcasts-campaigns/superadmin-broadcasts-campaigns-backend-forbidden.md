# communication-broadcasts-campaigns — Forbidden Patterns

- Never falsely return `deliveryStatus: 'DELIVERED'` or fake `deliveredAt` without actual delivery worker confirmation.
- Never return `ownerName` or `phone` PII from `GET /superadmin/broadcasts/tenants`.
- Never return `data: null` from `DELETE /superadmin/broadcasts/:id` (FE expects `{}`).
- Never rewrite applied migration `1766477620000`.
- Never add `exports:` to the submodule or aggregator module.
- Never import sibling submodules (`communication-messaging-center`, `communication-notifications`, `gyms-directory`).
