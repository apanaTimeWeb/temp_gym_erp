# Admin Gyms Branches Directory — Forbidden Invariants & Anti-Patterns

1. **Never allow branch mutations without `Idempotency-Key`, SaaS `branch_limit` quota check, `FOR UPDATE` tenant lock, and last-active-branch protection.**
   Consequence: Enables concurrent race creation past plan limits, duplicate branch codes, or deactivating the gym's final active branch.
   Rule: `Rule 103` (Idempotency), `Rule 39` (Tenant Isolation), `Rule 41` (Concurrency Locks). *(Updated 2027-01-02 per owner-approved Admin Branch CRUD scope.)*

2. **Never import sibling sub-module TypeScript services, repositories, entities, or DTOs (e.g., `../admin-finance`, `../admin-hr`, `../admin-members`, `../admin-attendance`, `../gyms-comparison`).**
   Consequence: Creates tight cross-module coupling that breaks the Sub-Module ZIP Guarantee and fails ESLint `boundaries/element-types`.
   Rule: `Rule 0A.2` (Sibling Isolation Firewall), `Rule 74` (Mechanical Tooling Gate).

3. **Never accept `gymId` or `branchId` tenant scope from query parameters, headers, or request bodies.**
   Consequence: Allows forged cross-tenant access exposing every gym's revenue, expenses, staff, and member data.
   Rule: `Rule 0G` (Dual-Layer Multi-Tenancy), `Rule 39` (Database-per-Tenant Routing).

4. **Never sum `expenses` with `status <> 'REJECTED'` or omit finalized `payment_refunds` from branch `revenue`.**
   Consequence: Overstates expenses by counting unapproved drafts/pending records and overstates revenue by ignoring processed/disbursed refunds, breaking cross-role P&L parity.
   Rule: `Rule 118` (Single Canonical Financial Reporting Formula).

5. **Never mix rows across different ISO-4217 currencies or fabricate `equipmentCount` / missing metrics as `0`.**
   Consequence: Corrupts multi-currency branch totals silently and misleads operators with invented equipment inventory figures when no `equipment` table exists in `TENANT_DB`.
   Rule: `Rule 109` (Multi-Currency Minor Units), `Rule 82A` (No Fabricated Fallback Values).

6. **Never return raw `BranchEntity` ORM instances from services/controllers or expose unmasked `contactPhone`/`contactEmail` in list responses or `?format=rag` projections.**
   Consequence: Leaks schema internals (`gymId`, `deletedAt`) to clients and exposes PII in bulk lists and LLM context windows.
   Rule: `Rule 89` (Domain/Entity Separation), `Rule 43` (PII Masking), `Rule 117` (RAG Projection Sanitization).

7. **Never use hardcoded HTTP status integers (e.g. `200`, `404`), raw `process.env`, relative imports (`../`), or barrel files (`index.ts`).**
   Consequence: Fails ESLint/CI gates, introduces silent status-code typos, and breaks isolated portability.
   Rule: `Rule 9`, `Rule 10`, `Rule 13`, `Rule 84`.
