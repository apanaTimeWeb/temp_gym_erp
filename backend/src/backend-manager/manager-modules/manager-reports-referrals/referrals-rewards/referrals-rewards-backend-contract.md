# Frozen API & Event Contract — `referrals-rewards`

## Base Path
`/api/v1/manager/referrals` (Role: `MANAGER`, Tenant DB: `TENANT_DB`)

## HTTP Endpoints
| Method | Path | Idempotency-Key | Status | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/v1/manager/referrals/kpis` | No | `200` | `ReferralKpisWire` (`?format=rag` markdown supported) |
| `GET` | `/api/v1/manager/referrals` | No | `200` | `ReferralWire[]` + `meta: PaginationMeta` (`?format=rag` supported) |
| `GET` | `/api/v1/manager/referrals/:id` | No | `200` | `ReferralWire` (`?format=rag` markdown supported) |
| `POST` | `/api/v1/manager/referrals` | Required (UUIDv4) | `201` | `ReferralWire` |
| `POST` | `/api/v1/manager/referrals/:id/claim` | Required (UUIDv4) | `200` | `ReferralWire` |

## Enum Translation Boundary
- DB `referrals_reward_status_enum.NOT_APPLICABLE` serializes to wire `'N/A'` to match frozen FE Zod schema `REFERRAL_REWARD_STATUS_VALUES = ['PENDING', 'CLAIMED', 'N/A']`.
- DB `referrals_status_enum` (`PENDING`, `JOINED`, `REJECTED`) and `referrals_reward_type_enum` (`CASH`, `DISCOUNT`, `CREDIT`) match wire 1:1.

## Money Contract (Rule 109)
- `rewardAmount` (wire) = `reward_minor` (DB integer `>= 0`).
- `totalRewardsPaidOut` (wire KPI) = `SUM(reward_minor) FILTER (WHERE reward_status = 'CLAIMED')`.
- `currency` = ISO-4217 uppercase 3-letter string (`'INR'` default).

## Emitted Durable Events (`events_outbox`)
- `REFERRALS.REFERRAL.CREATED` (v1)
- `REFERRALS.REWARD.CLAIMED` (v1)
