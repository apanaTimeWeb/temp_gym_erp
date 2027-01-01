# dashboard-overview — Forbidden Invariants & Anti-Patterns

1. **Never return hardcoded/mock KPIs, fake `platformHealthScore`, or fabricated regions (`UAE`/`Singapore`) when PostgreSQL returns zero rows.**
   Consequence: Misleads Superadmin operators with invented business metrics and hides real empty/error states.
   Rule: `Rule 113` & `Gate 3` (Real Data & Truthful Empty States).

2. **Never return major-unit rupees/dollars instead of integer minor units (`BIGINT` paise/cents).**
   Consequence: FE `SuperadminDashboardFormatCurrency()` divides by `10 ** fractionDigits`, displaying amounts 100× too small.
   Rule: `Rule 122` & `Rule 82A` (Minor-Unit Monetary Parity).

3. **Never expose `ownerName`, `adminEmail`, or `phone` in `?format=rag` Markdown responses.**
   Consequence: Leaks tenant-owner PII into AI/RAG indexing streams.
   Rule: `Rule 35` & `Rule 117` (PII-Free RAG Projection).

4. **Never join `platform_gyms` directly with both `platform_saas_subscriptions` and `platform_saas_invoices` in one flat `GROUP BY`.**
   Consequence: Causes Cartesian fan-out that silently multiplies MRR, counts, and receivables. Always use scalar subqueries or `LEFT JOIN LATERAL`.
   Rule: `Rule 92` & `Gate 0.09` (Fan-Out-Free SQL Aggregation).

5. **Never require `Idempotency-Key` or create duplicate DDL/entities inside `dashboard-overview`.**
   Consequence: Breaks read-only `GET` semantics and violates single-table migration ownership.
   Rule: `Rule 39A` & `Rule 103` (Single Entity Owner & GET Idempotency Rule).

6. **Never import sibling domain modules (`superadmin-analytics`, `superadmin-billing`, `superadmin-gyms`) or add `exports:`.**
   Consequence: Destroys autonomous sub-module portability and creates DI coupling.
   Rule: `Rule 0A.2` & `Rule 0I` (Sibling Isolation Firewall).
