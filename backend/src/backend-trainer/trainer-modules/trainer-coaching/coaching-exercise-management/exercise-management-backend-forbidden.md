# Trainer Coaching Exercise Management — Forbidden Patterns (`Rule 78`)

1. **No Duplicate DDL for `TENANT_DB.exercises`** (`Rule 39A`): Owned exclusively by `backend-manager/exercise-library` (`1766480340000` + `1766483160000`).
2. **No Hard Delete on `exercises`** (`Rule 29`): Always soft-delete via `deleted_at = now()`; never execute `DELETE FROM "exercises"`.
3. **No Unscoped Cross-Gym Exercise Mutations** (`Rule 0G`, `Rule 39`): Every query/update/soft-delete binds `gym_id = $2::uuid AND deleted_at IS NULL`.
4. **No Dynamic SQL Sort Interpolation** (`Rule 92`): `sortBy` resolves strictly via `SORT_ALLOWLIST`.
5. **No Non-Null `data` on `DELETE`** (`Rule 67`, `Rule 82A`): FE Zod strictly validates `z.null()`.
