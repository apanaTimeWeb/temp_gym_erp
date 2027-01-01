# Forbidden Patterns — `manager-grievances/grievance-resolution`

1. **No Cross-Tenant / Cross-Branch Queries (Rules 0G, 39):** Never query, lock, update, resolve, or soft-delete `grievances` without binding BOTH `gym_id` AND `branch_id` from verified JWT `TenantContextService`. Never trust client headers/body/query for tenant ID.
2. **No Cross-DB Physical Foreign Keys (Rule 39B):** Never add a physical FK from `resolved_by_id` (logical `MASTER_DB` actor UUID) to `MASTER_DB.users`.
3. **No Double-Resolve or Terminal Status Edits (Rule 41):** Never overwrite a `CLOSED` or `RESOLVED` ticket via `POST /:id/resolve` or `PATCH /:id`; always lock `FOR UPDATE`, check state, and return `409 Conflict`.
4. **No Fake Empty Success on DB Errors (Gate 1 #03):** Never catch PostgreSQL errors and return `[]`, `0`, or HTTP `200`. Always log safe metadata and throw `GrievanceQueryFailedException` / `GrievanceMutationFailedException`.
5. **No Sibling Module Imports or Barrel Files (Rules 0A.2, 84):** Never import sibling `@Module`, service, repository, or DTO directly, and never create `index.ts` re-exports.
6. **No Raw HTTP Status Numbers or Untyped `any` (Rules 9, 69–70):** Always use `HttpStatus.*` enums and strict TypeScript types.
7. **No PII Leaks in Logs, Audit Snapshots, or RAG Output (Rules 17, 30, 117):** Never write raw complaint descriptions or unmasked member names to logs, `audit_logs`, or `?format=rag` responses.
8. **No Applied Migration Edits (Rule 24):** Never modify `1766479860000-ManagerGrievances-CreateGrievancesTable.ts`; add forward migrations only.
