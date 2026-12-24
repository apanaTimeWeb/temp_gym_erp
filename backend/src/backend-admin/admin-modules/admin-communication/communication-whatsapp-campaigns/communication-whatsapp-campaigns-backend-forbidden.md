# Communication WhatsApp Campaigns — Forbidden Patterns & Non-Negotiable Guards

- Do NOT leak raw member phone numbers in campaign recipient lists or `?format=rag` responses (Rule 35).
- Do NOT write directly to `members`, `member_subscriptions`, or `branches` (read-only joins only).
- Do NOT allow duplicate active `(campaign_id, member_id)` rows in `campaign_recipients` (`UQ_camp_recip_camp_member`).
- Do NOT rewrite base migration `1766479500000-AdminCommCampaigns-CreateCampaignTables.ts`.
- Do NOT import sibling business modules, services, repositories, or DTOs; keep zero root bootstrap calls.
