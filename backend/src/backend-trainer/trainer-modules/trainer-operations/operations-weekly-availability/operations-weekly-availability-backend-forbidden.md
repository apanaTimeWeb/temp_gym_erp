# Forbidden Rules — `operations-weekly-availability`

1. **Rule 0A.2 / 38 (No Sibling Imports or Leave Writes):** NEVER import `operations-leave-requests` or write to `TENANT_DB.trainer_leave_requests`.
2. **Rule 39A (Preserve Existing DDL):** NEVER rewrite or duplicate `1766480760000-TrainerAvail-CreateAvailabilityTable.ts` or `trainer-availability.entity.ts`.
3. **Rule 39 / 16 (Mandatory Tenant & Staff Scope):** NEVER read or replace availability without `gym_id` + `staff_id` + `deleted_at IS NULL`.
4. **Rule 29 (No Hard Deletes):** NEVER execute physical `DELETE FROM "trainer_availability"` — soft-replace via `deleted_at = now()`.
5. **Rule 103 / 84 (Idempotency & No Barrels):** NEVER bypass UUIDv4 `Idempotency-Key` on `PATCH` or add `index.ts` re-export barrels.
