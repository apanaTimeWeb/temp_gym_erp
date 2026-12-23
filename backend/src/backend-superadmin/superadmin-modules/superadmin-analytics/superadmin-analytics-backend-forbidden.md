# superadmin-analytics — Domain Forbidden Rules

1. `SuperadminAnalyticsModule` must remain a pure aggregator (zero controllers, services, repositories, or `exports:`).
2. Submodules must NEVER import sibling or `superadmin-billing` TS/entity/repo files.
3. Never fabricate revenue, churn, LTV, or CAC metrics when database tables are empty.
