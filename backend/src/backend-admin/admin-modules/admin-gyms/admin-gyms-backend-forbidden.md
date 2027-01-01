# `admin-gyms` — Master Domain Forbidden Directives

1. **Zero root business code:** Never place controllers, services, repositories, entities, or DTOs directly under `admin-gyms/` (`Rule 0A.2`, `Rule 0G-D`).
2. **Zero parent shared folders:** Never create `admin-gyms/common/` or `admin-gyms/shared/` (`Rule 0A.2`).
3. **Zero sibling imports:** Child sub-modules (`gyms-branches-directory/`, `gyms-comparison/`, `gyms-health-alerts-monitoring/`) MUST never import each other (`Rule 0A.2`, `Rule 74`).
4. **Zero cross-DB physical foreign keys:** `branches.gym_id` logically references `MASTER_DB.platform_gyms.id` as an indexed UUID only (`Rule 39B`).
5. **Zero unversioned endpoints:** All endpoints mount under `/api/v1/admin/...` (`Rule 26`, `Rule 38`).
