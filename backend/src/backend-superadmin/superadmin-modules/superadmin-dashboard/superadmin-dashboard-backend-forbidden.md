# superadmin-dashboard — Domain Forbidden Rules

- Never put business logic, controllers, repositories, or DDL in the domain root aggregator `SuperadminDashboardModule` (`Rule 0A.2`).
- Never import sibling domains (`superadmin-analytics`, `superadmin-billing`, `superadmin-gyms`) or add `exports:` (`Rule 0I`).
- Never fabricate KPI numbers or return major-unit amounts where FE expects integer minor units (`Rules 113, 122`).
