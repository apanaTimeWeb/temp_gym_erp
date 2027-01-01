# Sales Overview — Forbidden Patterns & Non-Negotiable Guards

- Do NOT write to `payments`, `members`, `branches`, or `tenant_settings` (read-only joins only — Rule 0A.2).
- Do NOT sum revenue across multiple ISO-4217 currencies or convert monetary minor units to floats (Rule 109).
- Do NOT include `PENDING`, `FAILED`, `REVERSED`, or `REFUNDED` payments in settled sales revenue.
- Do NOT accept unvalidated `branchId` strings or override tenant `gymId` from query parameters.
- Do NOT rewrite base migration `1766479320000-AdminSalesOverview-CreateReferralSourcesTable.ts`.
- Do NOT import sibling business modules, services, repositories, or DTOs; keep zero root bootstrap calls.
- Do NOT return unmasked member PII in sales overview or `?format=rag` projections.
