# Domain: `admin-communication` — Master Feature Index

- **Aggregator Module:** `admin-communication.module.ts` (mounted in `BackendAdminModule`)
- **Active Submodules:**
  - `communication-notices-and-announcements/` (Unit 19 — `announcements`, audience safety blocking `MANAGERS`, multi-branch targeting, KPIs, idempotent CRUD & `FOR UPDATE` pin toggle, `COMM.ANNOUNCEMENT.*` outbox events)
  - `communication-notifications-center/` (Unit 20 — `notifications`, strict `(gym_id, recipient_user_id)` inbox isolation, severity CHECKs, partial unread index, idempotent `read-all` & `:id/read` preserving initial `read_at`)
  - `communication-whatsapp-campaigns/` (Unit 21 — `campaign_templates`, `campaigns`, `campaign_recipients`, dedupe UNIQUE index, real audience counts, templates & PII-masked recipients)
- **Pending Submodules:** NONE (3/3 `admin-communication` submodules complete).
