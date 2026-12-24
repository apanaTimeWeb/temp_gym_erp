# Data Export Requests — Forbidden Patterns & Non-Negotiable Guards

- Do NOT generate CSV/XLSX/PDF files synchronously inside the HTTP request transaction (Rule 110).
- Do NOT return fake `downloadUrl`, signed URLs, or `fileContent` from `POST /api/v1/admin/data-export/requests`; store private `object_key = null` on enqueue (Rule 32 & Rule 110).
- Do NOT trust client `targetGym` to override verified JWT `gymId` tenant authority.
- Do NOT rewrite base migration `1766479560000-AdminDataExport-CreateExportRequestsTable.ts`.
- Do NOT create cross-DB foreign keys for `requested_by_user_id` or write directly to `branches` / sibling tables.
- Do NOT import sibling business modules, services, repositories, or DTOs; keep zero root bootstrap calls.
