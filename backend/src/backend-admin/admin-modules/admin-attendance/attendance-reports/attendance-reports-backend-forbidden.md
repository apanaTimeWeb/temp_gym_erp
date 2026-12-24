# Attendance Reports — Forbidden Patterns & Non-Negotiable Guards

- Do NOT create duplicate entities or migrations for `attendance_records` or `branches` (read-only consumer).
- Do NOT write to any sibling table from this reporting submodule.
- Do NOT invent a synchronous binary `/export` endpoint while the FE marks it `BINARY_EXPORT_CONTRACT_UNVERIFIED` (route async exports through `admin-data-export/data-export-requests`).
- Do NOT invent fake weekdays or non-zero rates on empty date windows (`peakDay: 'N/A'`, `attendanceRate: 0`).
- Do NOT import sibling business modules, services, repositories, or DTOs; keep zero root bootstrap calls.
