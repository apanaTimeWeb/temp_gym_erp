# affiliates-management — Backend API & Event Contract

## Owned HTTP Endpoints (`@Controller('superadmin/affiliates')`, `@Roles(UserRole.SUPERADMIN)`)

| Method   | Path                                       | Idempotency              | Status                        | Response                                                                            |
| -------- | ------------------------------------------ | ------------------------ | ----------------------------- | ----------------------------------------------------------------------------------- |
| `GET`    | `/api/v1/superadmin/affiliates`            | No                       | `200`                         | `ApiSuccess<AffiliateWireItem[]>` + `meta: PaginationMeta` (supports `?format=rag`) |
| `GET`    | `/api/v1/superadmin/affiliates/:id`        | No                       | `200` / `404`                 | `ApiSuccess<AffiliateWireItem>` (supports `?format=rag`)                            |
| `POST`   | `/api/v1/superadmin/affiliates`            | UUIDv4 `Idempotency-Key` | `201` / `409`                 | `ApiSuccess<AffiliateWireItem>` (`X-Cache: IDEMPOTENCY_HIT` on replay)              |
| `PATCH`  | `/api/v1/superadmin/affiliates/:id`        | UUIDv4 `Idempotency-Key` | `200` / `404` / `409`         | `ApiSuccess<AffiliateWireItem>` (blank/`****` payoutDetails preserves existing)     |
| `PATCH`  | `/api/v1/superadmin/affiliates/:id/status` | UUIDv4 `Idempotency-Key` | `200` / `404`                 | `ApiSuccess<AffiliateWireItem>` (`status`: `ACTIVE` \| `INACTIVE`)                  |
| `DELETE` | `/api/v1/superadmin/affiliates/:id`        | UUIDv4 `Idempotency-Key` | `200` / `404`                 | `ApiSuccess<null>`                                                                  |
| `POST`   | `/api/v1/superadmin/affiliates/:id/pay`    | UUIDv4 `Idempotency-Key` | `200` / `400` / `404` / `409` | `ApiSuccess<AffiliateWireItem>` (row-locked payout, zeroes `pendingPayout`)         |

## Wire Contract Notes

- `commissionEarned` and `pendingPayout` are integer minor units (`BIGINT` in PostgreSQL).
- `commissionRate` is percentage (`0..100`), persisted as integer `commission_bps` (`0..10000`).
- Legacy DB statuses `PAUSED` and `BLOCKED` map cleanly to wire `'INACTIVE'`.
- `bankDetails` on read is masked (`****XXXX`), never raw plaintext.
- `PATCH /api/v1/superadmin/affiliates/:id` treats `""` and `****`-prefixed strings as unchanged.

## Emitted Durable Outbox Events (`MASTER_DB.events_outbox`)

- `SUPERADMIN.AFFILIATE.CREATED`
- `SUPERADMIN.AFFILIATE.UPDATED`
- `SUPERADMIN.AFFILIATE.STATUS_CHANGED`
- `SUPERADMIN.AFFILIATE.DELETED`
- `SUPERADMIN.AFFILIATE.COMMISSION_PAID`

## Same-DB Write Contract

- `POST /api/v1/superadmin/affiliates/:id/pay` atomically inserts a `PAID` row into `MASTER_DB.platform_affiliate_payouts` via local parameterized SQL (zero TS/entity imports from `affiliates-payout-history`).
- Sibling migration `1766478400000-SuperadminAffiliatePayouts-UpgradeBigintAndAddMethodColumn.ts` already upgraded `platform_affiliate_payouts.amount_minor` to `BIGINT`. `PAYOUT_TABLE_INT4_MAX = 2_147_483_647` remains enforced in `payout.repository.ts` as a conservative per-payout cap returning `400 SUPERADMIN.AFFILIATE.PAYOUT_LIMIT_EXCEEDED` pending any explicit product/finance cap increase.
