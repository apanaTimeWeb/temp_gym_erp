# Domain Dependencies: `admin-hr`

| Sub-module | Owned Tables | Read-Only Tables | Core Contracts | Sibling DI |
|---|---|---|---|---|
| `hr-staff-management` | `TENANT_DB.staff`, `TENANT_DB.branch_staff` | `TENANT_DB.branches`, `TENANT_DB.salary_advances`, `TENANT_DB.staff_dues` | 6/7 host infra | None (0) |
| `hr-performance-analytics` | None (read-only) | `TENANT_DB.{tenant_settings,branches,staff,coaching_sessions,pt_assignments,attendance_records}` | 3/7 host infra | None (0) |
