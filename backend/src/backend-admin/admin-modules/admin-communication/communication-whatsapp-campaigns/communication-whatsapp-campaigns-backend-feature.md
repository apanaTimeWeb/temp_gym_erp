---
feature: "communication-whatsapp-campaigns"
owner_role: "admin"
domain: "admin-communication"
api_version: "v1"
route_prefix: "/api/v1/admin/campaigns"
db_target: "TENANT_DB"
owned_tables:
  - "campaign_templates"
  - "campaigns"
  - "campaign_recipients"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 17
external_dependency_slots_used: 3
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-29"
---

# Communication WhatsApp Campaigns — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Owns `campaign_templates`, `campaigns`, `campaign_recipients`, and strictly 3 read-only preview endpoints under `/api/v1/admin/campaigns/*`. Zero outbound sends or sibling writes exist in the FE contract.

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/campaigns/audiences` | `QueryController.fetchAudiences` | Not required | `TIER_2_STANDARD_CRUD` |
| `GET` | `/api/v1/admin/campaigns/templates` | `QueryController.fetchTemplates` | Not required | `TIER_2_STANDARD_CRUD` |
| `GET` | `/api/v1/admin/campaigns/recipients` | `QueryController.fetchRecipients` | Not required | `TIER_2_STANDARD_CRUD` |

## 3. Permissions and Role Rules
`@Roles(UserRole.ADMIN)` on `QueryController`; missing actor throws `401 CAMPAIGNS.AUTH.UNAUTHENTICATED`.

## 4. Multi-Tenancy & Database Isolation
`gymId` comes strictly from verified `TenantContextService.getGymId()`. Optional `branchId` validates RFC UUID (`400`) and active ownership inside caller `gym_id` (`404 CAMPAIGNS.BRANCH.NOT_FOUND` on foreign branch).

## 5. Owned Schema & Migrations
- Base migration (unchanged): `1766479500000-AdminCommCampaigns-CreateCampaignTables.ts`.
- Forward additive migration: `1766481960000-AdminCommCampaigns-AddTemplateAndDeliveryConstraints.ts` (`is_active`, `sort_order`, `audience_code`, `provider_message_id`, `error_code`, 3 CHECK constraints, `UQ_camp_recip_camp_member` dedupe unique index, 3 lookup indexes).
- All 3 entities registered at `backend/src/database/tenant-entities.registry.ts:93-95`.

## 6. Same-DB Read-Only Joins
Read-only queries across `members`, `member_subscriptions`, and `branches` strictly scoped by `gym_id` and `deleted_at IS NULL`.

## 7. Monetary Scope (Rule 109)
Non-monetary module (reads `members.cached_due_minor > 0` boolean predicate only).

## 8. Concurrency & Atomicity
Strictly read-only GET queries; `UQ_camp_recip_camp_member` guarantees DB-level duplicate-send prevention inside any future campaign dispatch job.

## 9. Idempotency Contract (Rule 103)
Read-only GET endpoints; Rule 103 excludes GET from `Idempotency-Key`.

## 10. Events & Transactional Outbox (Rule 50)
`emittedEvents: []`, `consumedEvents: []`.

## 11. Caching & Invalidation (Rule 106)
Tenant-scoped Redis cache keys (`audiences`, `templates`, `recip:${audienceId}:${branchId}:${page}:${limit}`, 45s TTL).

## 12. Audience Window Semantics (Rule 118)
- `PENDING_FEES`: active members with `cached_due_minor > 0`.
- `EXPIRING_SOON`: active members with an active `member_subscriptions` row whose `end_date` falls within `CURRENT_DATE..CURRENT_DATE + 7`.
- `ALL_ACTIVE`: all active, non-deleted members.

## 13. Security & PII Masking (Rule 35)
Member phone numbers are masked as `••••••XXXX` in both JSON `recipients` responses and `?format=rag` Markdown projections. Parameterized SQL, `statement_timeout` enforced & reset, zero raw SQL leaks.

## 14. Validation
`class-validator` + `class-transformer` validate `audienceId` (canonical uppercase enum), `branchId` (optional UUID or `ALL`), `page`, and `limit` (`1..100`).

## 15. Error Handling & Envelope
Standard `ApiResponse<T>` / `ApiError` with stable `CAMPAIGNS.*` codes (`400`/`401`/`404`/`500`) plus `?format=rag` Markdown recipients projection.

## 16. Localization (EN / HI)
`whatsapp-campaigns-locales/{en,hi}/admin-communication-whatsapp-campaigns-{messages,errors}.json` — 1:1 parity verified by contract spec and `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_communication/communication_whatsapp_campaigns`).
2. Entity/lifecycle: 3 co-lifecycle campaign tables (`campaign_templates`, `campaigns`, `campaign_recipients`).
3. Prod `.ts` source files: `17` (within `5–20` target; Rule 7 split into `read` & `recipient` repos).
4. Standalone tests: 2 Jest specs, 8-state catalog, DI harness, repeat-safe seed helper.
5. DI/sibling isolation: zero sibling imports; `3/7` core slots.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Mounted in `AdminCommunicationModule`; migration `1766481960000` (#63) in `tenant-runtime-migrations.registry.ts`; 3 SLA entries in `endpoint-sla.registry.ts`.

## 19. Frontend Contract Parity & FCRs
Logged `FCR-081..FCR-084` (`/api/v1` prefix, canonical `audienceId` `PENDING_FEES|EXPIRING_SOON|ALL_ACTIVE`, masked phone Rule 35 vs `wa.me` deep-link note, non-UUID mock IDs + pagination `meta`).

## 20. Test Coverage & Verification Evidence
Unit + contract specs (`2/2` suites, `6/6` tests passed), 8-state catalog, DI harness, repeat-safe seed, `type-check=0`, scoped `eslint=0`, `build=0`, `test:sql-parity=0` (`100` migrations / `101` entity files / `97` tables), `test:encoding=0` (`2155` files), `locales:merge=0` (`100` EN + `100` HI), and disposable PostgreSQL proof (`TENANT_MIGRATIONS_RUN=63`, `TPL_COLS=11`, `CAMP_CHECKS=["CHK_campaigns_aud_code"]`, `RECIP_IDXS=["IDX_camp_recip_gym_status","PK_campaign_recipients","UQ_camp_recip_camp_member"]`, `BAD_AUD_23514=true`, `BAD_TPL_TITLE_23514=true`, `DUP_RECIP_23505=true`, `COUNTS={"pending_fees":1,"expiring_soon":1,"all_active":2}`, `TEMPLATES=1`, `PENDING=1`, `EXPIRING=1`, `ALL=2`, `PG_VERIFY_CAMPAIGNS_OK=true`, `CLEANED_DISPOSABLE_DBS=true`). Zero Selenium / backend E2E / HTTP API testing per user rule.

## 21. Known Environment Caveats
Local Redis (`6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip host-deferred.

## 22. Version History
- `2026-12-24` — Unit 21 implemented, completing all 3 `admin-communication` submodules, and verified against disposable PostgreSQL (`63` tenant migrations).
- `2026-12-29` — Deep FE+BE Unit 12 parity audit: added `CAMPAIGNS_LIMITS.MAX_PAGE` (`10_000`) + `@Max` on `CampaignRecipientsQueryDto.page`, replaced raw HTTP status literals in `mock-scenarios.ts` with `HttpStatus.*`, added `MAX_PAGE` + `isEnum` validation regression tests.
