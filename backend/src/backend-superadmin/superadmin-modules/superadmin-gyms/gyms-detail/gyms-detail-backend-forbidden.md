# gyms-detail — Forbidden Invariants & Anti-Patterns

1. **Never import from sibling `gyms-directory` or re-export services via `exports:` on `GymsDetailModule`.**
   Consequence: Breaks autonomous sub-module isolation and creates hidden DI coupling.
   Rule: `Rule 0A.2` & `Rule 0I` (Sibling Isolation Firewall).

2. **Never select or return `platform_gyms.aadhaar_encrypted`.**
   Consequence: Exposes sensitive encrypted identity documents on a read-only overview endpoint.
   Rule: `Rule 35` & `Rule 14` (Data Privacy & Secret Protection).

3. **Never emit `ownerName`, `adminEmail`, `phone`, `gstin`, or `address` in `?format=rag` Markdown responses.**
   Consequence: Leaks tenant-owner PII into AI/RAG indexing streams.
   Rule: `Rule 117` (PII-Free RAG Projection).

4. **Never fabricate fake billing, usage, satisfaction, or trend numbers when source rows are absent.**
   Consequence: Misleads Superadmin operators into acting on invented tenant health/revenue signals.
   Rule: `Rule 113` & `Gate 3` (Truthful Empty/Zero Values).

5. **Never join `platform_saas_subscriptions`, `platform_saas_invoices`, `platform_usage_meters`, and `platform_support_tickets` in one flat query.**
   Consequence: Produces Cartesian fan-out multiplying invoice counts, ticket counts, and usage totals. Use parallel independent queries.
   Rule: `Rule 92` & `Gate 0.09` (Fan-Out-Free Aggregation).

6. **Never create duplicate entities/migrations or barrel `index.ts` files inside `gyms-detail`.**
   Consequence: Violates single-table migration ownership and breaks tree-shaking / portability.
   Rule: `Rule 39A` & `Rule 84`.
