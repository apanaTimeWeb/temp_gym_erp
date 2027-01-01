# Contract — `manager-finance-expenses/finance-payments-and-summary`

## 1. HTTP Endpoints (1:1 Frontend Parity)
| Method | Path | Auth & Guard | Status | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/v1/manager/finance/payments` | JWT + `@Roles(UserRole.MANAGER)` | Live (`?format=rag`) | `{ payments, total }` + `meta: PaginationMeta` |
| `GET` | `/api/v1/manager/finance/payments/member/:memberId` | JWT + `@Roles(UserRole.MANAGER)` | Live (`?format=rag`) | `Payment[]` |
| `GET` | `/api/v1/manager/finance/summary` | JWT + `@Roles(UserRole.MANAGER)` | Live (`?format=rag`) | `FinanceSummary` (Rule 118 net revenue) |
| `GET` | `/api/v1/manager/finance/export?format=csv\|pdf` | JWT + `@Roles(UserRole.MANAGER)` | CSV live; PDF `501` | `{ url: 'data:text/csv;charset=utf-8,...' }` |
| `POST` | `/api/v1/manager/finance/payments` | JWT + `@Roles(UserRole.MANAGER)` + `@Idempotent()` | `409 CONTRACT_CONFLICT` | Fail-closed pending owner decision |

## 2. Documented Conflicts & Notes
- `CONTRACT_CONFLICT` (`POST /api/v1/manager/finance/payments`): FE `features.md` & `forbidden.md` explicitly disagree on payment collection inside this analytics leaf; endpoint kept registered and fails closed with `409 FINANCE.PAYMENT.COLLECTION_CONTRACT_CONFLICT`.
- `CONTRACT_MISSING` (`GET /export?format=pdf`): No PDF renderer dependency exists in `backend/package.json`; returns honest `501 FINANCE.EXPORT.PDF_UNAVAILABLE`.
- `SOURCE_CONFLICT` (`method`/`status`): `BANK_TRANSFER|ONLINE_GATEWAY -> NetBanking`, `Other` returns empty list / `0`; `DUE` maps to `PENDING|PARTIAL`.
- `DEFERRED_TO_HOST_RUNTIME`: Live PostgreSQL SQL queries and `information_schema` diff.
