# Communication Notices & Announcements — Forbidden Patterns & Non-Negotiable Guards

- Do NOT allow cross-gym `MANAGERS` audience in requests or database rows (`CHK_announcements_audience`).
- Do NOT accept unvalidated/foreign branch UUIDs or allow query `gymId` to override verified JWT `gym_id`.
- Do NOT bypass `Idempotency-Key` UUIDv4 on POST, PATCH, DELETE, or pin mutations (Rule 103).
- Do NOT toggle `is_pinned` without `FOR UPDATE` locking inside `UnitOfWorkService`.
- Do NOT rewrite base migration `1766479380000-AdminCommNotices-CreateAnnouncementsTable.ts`.
- Do NOT add cross-DB physical FKs from `created_by_user_id` to `MASTER_DB.users`.
- Do NOT import sibling business modules, services, repositories, or DTOs; keep zero root bootstrap calls.
