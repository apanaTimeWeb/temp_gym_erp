# analytics-reports-cancellations — Backend API Contract

## Owned HTTP Endpoint (`@Controller('superadmin/reports')`, `@Roles(UserRole.SUPERADMIN)`)

| Method | Path                                       | Idempotency    | Status                        | Response                                                         |
| ------ | ------------------------------------------ | -------------- | ----------------------------- | ---------------------------------------------------------------- |
| `GET`  | `/api/v1/superadmin/reports/cancellations` | No (read-only) | `200` / `400` / `401` / `403` | `ApiSuccess<CancellationsRecordWire[]>` (supports `?format=rag`) |

## Query Parameters

- `preset`: `'THIS_MONTH' | 'LAST_MONTH' | 'LAST_3_MONTHS' | 'LAST_6_MONTHS' | 'THIS_YEAR' | 'CUSTOM'` (default `'THIS_MONTH'`; FE sanitizes untrusted URL presets to allowlist)
- `startDate` / `endDate`: required real UTC `YYYY-MM-DD` dates when `preset='CUSTOM'` or either bound is passed (`startDate <= endDate`)
- `search`: optional trimmed string (`<= 200`), escaped `ILIKE` across `gym_name`, `owner_name`, `plan`, and lifecycle `reason`
- `plan`: optional filter (`ALL` or escaped `ILIKE` match on `p.name`, `p.code`, `g.plan_label`)

## Wire Mapping (`CancellationsRecordSchema` 1:1)

- `id` <- `s.id`
- `gymName` <- `COALESCE(g.gym_name, 'Deleted Gym')`
- `ownerName` <- `COALESCE(g.owner_name, 'Unknown Owner')`
- `plan` <- `COALESCE(p.name, g.plan_label, 'Unknown')`
- `cancelledAt` <- `YYYY-MM-DD` UTC from `s.updated_at`
- `reason` <- latest `platform_gym_lifecycle_events.reason` (`LATERAL`, fallback `'Not specified'`)
- `mrr` <- integer minor units (`ANNUAL` normalized via `ROUND(amount_minor / 12)`)
- `daysActive` <- `GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (s.updated_at - s.starts_at)) / 86400))::int`
