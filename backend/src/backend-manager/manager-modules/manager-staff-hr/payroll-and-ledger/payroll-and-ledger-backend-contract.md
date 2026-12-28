# Backend Contract — `payroll-and-ledger`

| Method & Path | Idempotent | Summary |
|---|---|---|
| `GET /api/v1/manager/hr/payrolls` | No | Paginated branch payrolls + `meta` (`?format=rag`) |
| `GET /api/v1/manager/hr/payrolls/:id` | No | Single payroll detail (`?format=rag`) |
| `POST /api/v1/manager/hr/payrolls/generate` | Yes | Generate missing monthly payrolls + balanced journals |
| `POST /api/v1/manager/hr/payrolls` | Yes | Create single payroll + balanced journals |
| `PATCH /api/v1/manager/hr/payrolls/:id` | Yes | Update payroll amounts/notes + delta `SALARY_PAID` journal |
| `PATCH /api/v1/manager/hr/payrolls/:id/status` | Yes | Transition status (`PENDING`/`PARTIAL`/`PAID`) |
| `GET /api/v1/manager/hr/summary` | No | Tenant-TZ current-month HR & payroll KPIs (`?format=rag`) |
| `GET /api/v1/manager/hr/ledger/:staffId` | No | Chronological immutable staff ledger + running balance (`?format=rag`) |
| `POST /api/v1/manager/hr/ledger/advance` | Yes | Disburse salary advance + balanced `ADVANCE_GIVEN` journal |
| `POST /api/v1/manager/hr/ledger/paydue` | Yes | Settle pending payrolls FIFO + `staff_dues` + `DUE_PAID` journal |

## Sibling Boundary
- `GET /api/v1/manager/hr/staff`, `GET /api/v1/manager/hr/staff/:id`, and `GET /api/v1/manager/hr/staff/:staffId/attendance` remain owned by `staff-directory` (Unit 31).
