# FRONTEND + BACKEND — INTEGRATION AUDIT, FIXES AUR DOBARA JAANCH

Scope = [role / domain / submodule / exact frontend and backend paths]
Current instruction = [audit / continue / next / status]
Stack = Next.js, React, TypeScript, Tailwind, TanStack Query, Zustand, NestJS, TypeORM, PostgreSQL, Redis, BullMQ

## Is prompt ka use

Ye **combined integration repeat prompt** hai. Har message par ise current unit ke instruction ke saath use karo. Alag frontend-only ya backend-only repeat prompt dena required nahi hai. In original governing documents ki current copies session mein available hon aur har applicable rule check ho.

1. `WEB_FRONTEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md`
2. `WEB_FRONTEND_UI_UX_DESIGN.md`
3. `BACKEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md`

Jab koi document missing/unreadable ho, exact naam aur affected verification `NOT_VERIFIED` / `BLOCKED_BY_SUPPLIED_SCOPE` record karo. Available independent safe work complete karo. Na padhi hui file ya unknown rule ko verified mat batao. Examples aur naming patterns ko real project contracts mat maano. Har gate par corresponding original sections se check karo, sirf is short file ki wording par rely mat karo.

Scope mein role/domain dene par verified units discover karo. `superadmin`, `admin`, `manager`, `trainer`, `member` roles hain. **Ek integration unit = ek frontend autonomous submodule + uska verified 1:1 backend owner + us flow ka authorized DB/infrastructure boundary.** Exact existing frontend/backend path source se lo. Ek time par sirf ek unit audit, fix aur recheck karo.

Conversation, progress aur final simple Roman Hinglish mein. Paths, commands, code, original rule IDs aur structured evidence English mein. `status` request ko current tracker ka sachcha status samjho, agle unit ki approval nahi.

## Authority, safety aur evidence [P0]

- Security, privacy, authorization, tenant isolation, legal/compliance aur data integrity first. Database constraints, backward-compatible migration aur transaction integrity bhi mandatory. Phir explicit user-approved scope aur verified API/domain contracts. Backend concerns mein backend architecture, web structure aur visual concerns mein frontend architecture/UI document ki applicable precedence follow karo. Agar governing sources ya verified contract genuinely conflict karein toh `SOURCE_CONFLICT` ya `CONTRACT_CONFLICT` record karo. Conflict invent karke resolve mat karo.
- Actual code, route registration, DTO, schema, migration registry, test output aur user-approved contracts se evidence lo. `VERIFIED` ya `DERIVED` ke saath exact basis do. Unknown external business behavior `CONTRACT_MISSING`. Evidence missing ho toh `NOT_VERIFIED` ya `BLOCKED_BY_SUPPLIED_SCOPE`. Unavailable runtime ka actual prerequisite aur command `DEFERRED_TO_HOST_RUNTIME`. Source pass, local fixture, real API, browser integration aur production evidence separately report karo. Kabhi fabricated execution, contract, formula, schema, permission ya result mat do.
- Is request mein current paired FE aur BE unit ke authorized files, local API wiring, tests, docs aur owned safe migrations fix kar sakte ho. Shared infrastructure, parent shell, another unit, new package ya public contract change sirf jab explicitly within authorized scope ho. Required out-of-scope fix ka owner, impact aur evidence record karo. Dependencies ke absence ko fake implementation se cover mat karo.
- Production deploy/writes, real payments, real customer messages, destructive actions aur user ke existing DB ko drop/reset/truncate karna mana hai. Isolated test database, synthetic identities, approved local mock provider/sandbox aur test-only state use karo. Code/provider adapter mocked ho toh external provider integration verified mat bolo. No real secrets in output, screenshots, logs or fixtures.
- Existing lockfiles, `package.json`, Node/TypeORM versions, scripts, env schema aur actual app setup pehle check karo. Existing non-conflicting locked dependencies respect karo. No unapproved install/upgrade or stack substitution. Structure aur P0 pehle, P1/P2 baad mein. Existing user edits aur features preserve karo. Current unit ke independent safe fixes blocker hone par bhi continue karo.

## Ek baar mein ek paired submodule [P0]

- Tree, route registration, endpoint registry aur tracker se scope roster, stable unit IDs, role/domain, FE path, BE owner/path aur evidence nikaalo. Missing or duplicate pairs ko roster mein record karo, unke naam ya ownership invent mat karo. Roster discovery kisi sibling ka business audit nahi hai. Single exact unit scope mein `Y=1`.
- Pehli baar user-selected unit, otherwise verified first pending unit. Current incomplete unit ka authorized work continue karo. Ek approval sirf ek unit ke liye. Doosre unit ka audit, planning, dedicated test ya fix background mein bhi mat shuru karo. Shared dependency inspection sirf current flow ke liye, write sirf authorized scope mein.
- `Y` = scope ke unique integration units. `X` = fully verified units. `X + open = Y`. Unknown count/ID ko `?` with reason. Split/reopen/new explicitly approved scope par old → new ID/path mapping aur count reason record karo. Ek unit ko duplicate mat gino. Har gate ke baad three checklists aur tracker save karo, existing authoritative tracker aur user edits preserve karo.
- `NEXT`/`next submodule` agar current unit incomplete hai toh use silently skip nahi karta. Current authorized work continue karo. Current complete aur exact next unit pending ho tab clear `haan`, `NEXT` ya us unit ka explicit instruction sirf us next unit ko approve karega. Prior broad scope, silence aur status request approval nahi.
- Current unit mein har verified safe defect fix → failed case and regression rerun → evidence and tracker update → fresh inspection. “Baaki fix karun?” mat poochho. Missing access, required product decision, out-of-scope change ya irreversible action par sirf affected workstream stop karo aur exact owner action do.

## Structure aur strict 1:1 ownership [P0]

- FE canonical `src/app/frontend_{role}/{role}_{domain}/{domain}_{capability}/` snake_case. One route tree, no route groups. Domain root navigation `layout.tsx`, redirect `page.tsx`, domain doc trio aur child submodules. Business files canonical local folders mein. `page.tsx` → `[Role][Submodule]Main.tsx` → hooks → api/state. Dynamic/parallel routing entries documented exceptions hain. `_private` non-routable.
- BE canonical `src/backend-{role}/{role}-modules/{role}-{domain}/{submodule}/` kebab-case. `{role}-core/` framework infrastructure only. Domain root pure aggregator, master docs/dependency map and approved exceptions. Autonomous submodule root registration, `AI_REPAIR_SCOPE.md`, doc trio, `contracts/` aur capability-prefixed artifact folders. `members-directory/directory-services/admin-members-directory-...` naming. Required folders and applicable migrations/seeds/jobs/adapters. `forFeature()` where applicable, no feature `forRoot()`, duplicate pool or global bootstrap.
- Har primary sidebar → FE domain → FE submodule → BE domain → paired BE submodule → endpoint owner → owned DB flow ka **bidirectional mapping** banao. FE-to-BE aur BE-to-consumer dono directions check karo. Pure local UI action aur approved non-UI/backend endpoint ka purpose separately record karo. Prefix match proof nahi. Existing verified contracts aur actual `@Controller` method/full prefix, registration aur calls se prove karo. Unknown ownership ko open rakho.
- Har FE `config/[role]_[submodule].url_config.ts` mein `_ROUTES` aur `_API` typed exports. Navigation sirf `_ROUTES`; own API and mock handlers `_API`. Sibling feature dono import nahi kare. Business code mein raw `fetch`/`axios`, hardcoded endpoint, sibling HTTP/proxy, sibling service/repo/DTO/DI, cross-feature business shared folders, caches, cross-invalidation, barrels aur cycles forbidden. Composite flow owning submodule ke verified backend workflow endpoint se. Existing documented platform-wide infrastructure/lookup exception ko actual contract aur scope se verify karo, sibling business lookup ko exception label dekar allow mat karo.
- Related same-database **read-only joins** and same-database FKs allowed jab verified schema, tenant scope aur ownership documented ho. One authoritative owner per physical table and migration. Cross-DB physical FK nahi, logical indexed ID + verified contract. Direct sibling-owned table writes forbidden unless specifically authorized owner contract/approved workflow boundary and applicable architecture rules establish otherwise. External side effects outbox events/approved workflow se, no direct sibling internal coupling.
- Domain boundaries actual aggregate lifecycle, frontend navigation, entity ownership aur integration evidence se. No arbitrary fixed domain count, vague junk drawer, unrelated mergers, nested business submodules or action-only nano modules. Check five gates separately. FE target 5–20 executable business files, route stubs/docs/config/contracts/locales/mocks/tests exclude. BE 5–20 TS/Python source files, docs/.gitkeep/JSON manifest exclude. <3 nano violations and >25 + 3 independent FE workflows/BE lifecycles evaluate per original documents. Domain Promotion Law separately apply. Sirf count se cohesive workflow mat todo. Counts, owner, old → new routes and decision record. Authorized split mein dono sides and tests/docs align. Out-of-scope split ya contract conflict open rakho.

## Integration lock — real backend aur strict submodule isolation [P0]

Is section ko current unit ke har data-driven screen, action, API aur validation branch par apply karo. Sirf default list ya ek successful request check karke poora unit pass mat karo.

### Live integrated frontend mein real backend data

- Current unit ke tables, detail views, modals, forms, KPIs, charts, entity/catalog dropdowns, search, filters, pagination, counts aur mutation outcomes ko paired backend ke verified endpoint aur real isolated PostgreSQL state se connect karo. Loading/empty/error/denied behavior bhi real response ya controlled fault evidence se verify karo. Static, non-business UI configuration aur translations apni approved local files mein reh sakti hain.
- Active integrated frontend ya production path mein MSW interception, service-worker mock handler, route interception, demo records, local JSON fixtures, hardcoded business arrays/KPI/price, fake response, fake success ya failure par mock fallback se business data mat dikhao. Feature ke `components/`, `hooks/`, `api/`, `state/`, `constants/`, Next.js server path aur feature config mein mock imports/conditional flags/indirect fallbacks khojo. Browser mocks off hone ke saath backend stub ya in-memory repository ko real database implementation mat samjho.
- Migration strategy additive ho. Local MSW fixtures, handlers, scenarios aur harness ko standalone development ya isolated unit/component tests ke liye preserve karo, jab governing documents require karein. Unhe current unit ke integrated/local-real-backend mode, release path ya production se disabled aur disconnected rakho. Mock fixture ko actual data batakar render mat karo. User agar mock artifact delete karna explicitly kahe, toh source rules aur test impact check karke authorized scope ke andar hi handle karo.
- Current unit ki endpoint/action inventory se har data-driven flow ke liye actual request ka URL, method, response and requestId, paired real server handling aur applicable DB read/write ka sanitized evidence jodo. Browser route intercept/MSW service worker, environment flags aur accidental mock server ka status check karo, including reload and navigation. Read-only views ke liye known synthetic DB rows aur frontend fields match karo. Writes ke liye UI → real API → committed test DB → fresh read → reload match karo. A network request ka dikhna akela proof nahi ki displayed data real source se aaya.
- Required real endpoint, permission, UI field, row source ya safe runtime unavailable ho toh us flow ko `NOT_VERIFIED`, `CONTRACT_MISSING` ya applicable blocker do. UI feature preserve karo. Mock fallback, invented endpoint, arbitrary formula ya static fallback laga kar integrated pass mat do. Controlled mock response se error UI test kiya ho toh `CONTROLLED_FAULT` mark karo, real backend rejection ka separate case open rahe.

### Zero sibling import, re-export aur API smuggling

- **Frontend:** current submodule kisi sibling submodule, doosre domain ya role ke business component, hook, store, context, type, schema, constants, utility, API client, fixture, handler, barrel ya `_ROUTES`/`_API` config ko direct ya indirect import/re-export na kare. `export ... from` / `export *`, dynamic `import()`, path aliases, wrapper/facade, indirect dependency chain aur shared business folder bhi scan karo. Own business artifacts local rakho. Approved zero-business core primitives aur role-navigation ka documented `_ROUTES` registration boundary follow karo. User navigation ke liye verified URL/typed params allowed hain, sibling business import nahi.
- **Backend:** current submodule sibling business controller, `@Module`, injectable service, repository, entity, DTO, mapper, helper, fixture ya business export ko import/inject/re-export na kare. Sibling API ko HTTP, proxy, internal client ya indirect orchestrator ke through call karke direct code import ban ko bypass mat karo. Host domain aggregator may register its own child modules. Core infrastructure contracts allowed as documented. Backend event/outbox contracts and approved cross-domain workflow boundary must satisfy original Rules 0A.2, 8, 39A/39B and 49, verified owner and authorized scope.
- Har frontend API method and URL ko resolved full path + HTTP verb + actual registered controller method + owning backend role/domain/submodule se match karo. Same domain, similar prefix, copied string, wrapper name ya `lookup` label proof nahi. Frontend submodule ki business request uske 1:1 owner controller ko jaye. Composite workflow and entity lookup ko verified owning endpoint se serve karo. Dusre submodule ka endpoint URL apne `_API` config mein rakhna bhi forbidden hai. Platform-wide shared lookup sirf tab acceptable hai jab woh actually platform-wide infrastructure contract hai, explicitly documented and approved hai, user scope allow karta hai, aur sibling business endpoint ki disguised copy nahi hai.
- CI/available local checks mein static dependency graph + `eslint-plugin-boundaries`/restricted-imports ki actual configuration, TypeScript aliases, dynamic imports and re-export paths verify karo. Frontend browser network log se **all current-unit data requests** ka method/path → owner ledger banao. Backend DI graph and outgoing HTTP clients ko bhi inspect karo. Naive text grep ya green lint alone pass nahi, checks ki configuration aur targeted negative behavior verify karo.
- Verified violation ho toh within approved paired unit source fix karo, real owning contract, route, data and tests recheck karo. Missing owner endpoint ya cross-scope change par issue ko open rakho aur exact owner/contract evidence do. Frontend ko sibling endpoint se temporary connect karke 1:1 pass mat batao.

## Gate 0 — Safe local setup, migrations aur real integration [P0]

00.01–00.07 setup par aur related change ke baad. Gate 1 inventory ke baad current unit mein 00.08–00.12 before/after. Actual repo commands and output record karo.

**00.01.** Scripts, lockfiles, env/config key names, ports, DataSources, migration registries, installed dependencies and approved services inspect karo. Secrets print mat karo. `FRAMEWORK_NOT_VERIFIED` / stack conflict evidence ke saath.

**00.02.** PostgreSQL aur Redis ke host, port, DB name, schema, credentials source aur test-only identity verify karo. Only disposable isolated local test MASTER_DB/TENANT_DB and synthetic test tenants/users use karo. Never connect destructive command to production, dev/user DB or unknown target. Agar safe environment unavailable ho, independent source work continue karo and real verification open rakho.

**00.03.** Applicable migration files, target DB, explicit ordered registries, duplicate timestamps, orphan files and applied history inspect karo. MASTER_DB/TENANT_DB boundaries aur owner verify karo. Glob-based runner ya schema drift ko silently pass mat karo.

**00.04.** Isolated fresh master and required tenant DB par apni registered chains dependency order mein apply karo. Required deterministic idempotent seeds and permission sync run karo. Missing/pending/failed registrations report karo. Existing applied history rewrite mat karo. No `synchronize:true`.

**00.05.** Authorized representative previous-schema snapshot available ho toh separate disposable copy par upgrade and compatibility verify karo. Fresh and upgrade outcomes separately report karo. Missing snapshot ko passed mat bolo.

**00.06.** Actual `information_schema`/`pg_catalog` se tables, columns, types, defaults, nullability, enums, PK/FK/UQ/CHECK, indexes, views/functions and correct DB/schema compare karo. Static SQL/entity audit and real PostgreSQL catalog test alag rakho.

**00.07.** Approved local backend, applicable workers/Redis and frontend start karo. Current unit ki every live data source and feature-flag path ke liye real backend vs mock/stub classification record karo. Health, DI, route registration, test login, API base path, credentials/cookies, CSRF, CORS and tenant context verify karo. Actual integrated business operation ke liye FE MSW/mock interception off prove karo. Test-only safe external adapters clearly label karo.

**00.08.** Registered entity, latest migration history and actual test schema se raw SQL/QueryBuilder ki `SELECT/FROM/JOIN/CTE/WHERE/GROUP/HAVING/ORDER/INSERT/UPDATE/DELETE/RETURNING/ON CONFLICT`, aliases, quoted identifiers, enum casts and parameter order milao. No invented column or enum.

**00.09.** Same-DB cross-module read par owner migration/entity, same DB, approved read contract, tenant scope, relation, missing rows, duplication, inflated count and totals check karo. No direct cross-owner write without applicable approved boundary.

**00.10.** Actual PostgreSQL + real backend par current unit ke default and alternate API paths, allowed filters, sorting, pagination, lookups, reports and authorized writes test karo. Known matching and non-matching test records compare karo.

**00.11.** Unique synthetic UI test record → request → owning backend → committed DB row → fresh API read → browser reload → same record and values. Applicable update/delete/restore/cancel and rejected operations verify karo. Test effects sirf disposable environment mein.

**00.12.** Browser/network/backend/DB failures ka root cause within authorized boundary fix karo. New migration ke baad registry/schema/fresh path phir verify karo. Restart only when needed. Failed case and affected regressions rerun, before/after evidence retain.

## Gate 1 — Feature inventory aur preservation [P0]

**01.** Before edits pages, tabs, actions, fields, permissions, endpoints, handlers, DTOs, jobs, events, owning tables and unfinished workflows inventory karo. Conditional and nested paths gino.

**02.** No feature, UI, page, endpoint, required field, method, test, permission or workflow delete/hide/disable/comment/simplify karke loss. Partial feature safe scope mein complete karo. Valid RBAC hiding, pending lock and destructive confirmation legitimate hain. Validation/security weaken nahi.

**03.** Old → new route/file/action mapping and expected behavior. Desktop/mobile access, old valid contracts and entry points compare karo. Broken capability restore and retest.

## Gate 2 — Every UI action [P0]

**04.** Buttons, CRUD, approvals, search, sorting, filter, pages, dropdowns, bulk, modals, navigation, KPI/chart drill-down, notifications, upload/download/export/print ka actual documented effect check karo.

**05.** Empty handlers, fake success, disconnected actions and local-only fake handoffs repair. Truly client-only UI action par API invent mat karo. Existing entity IDs route → selected record → request → response → mutation and display tak preserve karo, parent/child IDs confuse nahi.

**06.** Loading/empty/filtered-empty/validation/duplicate/denied/offline/retry/session expiry and relevant 401/403/404/409/5xx states test karo. Backend domain message verified safe ho toh plain text. Raw JS/SQL/stack/secret errors nahi. Network/timeout/unexpected errors localized. Retry actual retry and preserve data.

## Gate 3 — Real data aur persistence [P0]

**07.** Integrated local frontend aur production execution path par fake business records/KPI, hardcoded DB entity options, demo defaults, fake success, backend stubs and MSW fallback forbidden. Each current-unit data flow ka actual real backend provenance verify karo. MSW only isolated dev/tests. Missing plan rate/fee/deposit/penalty par applicable verified validation, invented fallback nahi. Genuine zero/false preserve.

**08.** Backend empty services, fake response, DB failure ko empty/zero/success bana kar chhupana forbidden. Real empty result and real failure distinguish karo. `requestId` aur safe error trace retain.

**09.** PostgreSQL authoritative business state, approved private object storage for files. Redis is cache/queue/locks/events as specified, durable transactional business source ka replacement nahi. Zustand/browser storage UI-only and non-sensitive.

**10.** Applicable committed record refresh, relogin and local service restart ke baad verify. Failed/cancelled mutation par unintended partial state/side effects na hon. Real provider contact/payment prohibited.

## Gate 4 — API aur har field ka chain [P0]

**11.** Har current-unit API ke liye resolved FE method + full path → actual backend controller + method + owning submodule mapping maintain karo, including lookup and composite routes. Direct, indirect wrapper/proxy and copied sibling URLs verify karo. Rules 67/82A. Active verified UI requirements, API method/full path, owner, auth, header, params, body, DTO, enum, limits, nullability, response/errors and OpenAPI freeze/reconcile karo. Contract change required ho toh actual authorized both sides/types/Zod/MSW/tests/docs update; product/security decision missing ho toh conflict open rakho. No one-sided silent change.

**12.** Har field, KPI, chart, relationship and lookup ka evidence chain banao — UI requirement → endpoint/response path → response DTO → domain service → repository/SQL → owned or approved read-only table/column → real row/verified derivation → formatter → rendered value. Unknown formula or data source guess mat karo.

**13.** Page → Main → hook → `apiFetch` → paired controller → server guards/validated DTO → local service/orchestrator → repository → DB → domain mapper → `ApiResponse<T>` → Zod → tenant-scoped Query → UI. Versioned query/command, strict `ValidationPipe`, nested validation, unknown-field rejection, safe typed error codes and `HttpStatus`. Success data + message + requestId, paginated top-level meta, failure `data:null`, error, errorCode, statusCode and applicable validationErrors. No raw ORM/SQL/stack or double wrapping. GET `?format=rag` only documented secure markdown exception.

**14.** UI URL/filter state → actual request params → backend DTO allowlist → scoped SQL → stable ordering → exact results and metadata. Query ceilings match UI choices. Preserve resource identity, total before pagination, page, limit, totalPages, hasNextPage/hasPrevPage. Verify no repeated/missing rows for deterministic fixture, filters reset page where applicable. Display label se backend enum invent mat karo.

## Gate 5 — Database integrity [P0]

**15.** Rule 39A/39B table owner, `MASTER_DB` vs `TENANT_DB`, migration/entity/schema/query/DTO fields, typed queryable columns and approved read-only joins/events. Single owner per table. Same-DB named FK ≤63 bytes, cross-DB logical UUID only. Schema defaults, nullability, enum/check parity, unique constraints/indexes, safe cascade and base fields. Operational soft-delete excludes records by default. Immutable ledger/event logs append-only, no soft-delete.

**16.** `synchronize:false`, explicit ordered registries, no editing already-applied migrations. Owned additive forward migration, compatibility, safe backfill, idempotent seeds and permission sync, validated recovery/guarded irreversible changes. No duplicate column to make wrong SQL pass. Fresh + prior schema tests actually run only on disposable DB.

**17.** Parameterized SQL, dynamic sort/filter allowlist, reject empty/null/undefined mutation criteria, scope in all read/write/join/aggregate/bulk operations. Affected row checks, 404 vs 409, transaction-bound EntityManager, rollback and QueryRunner release. N+1, actual index plans where available, timeouts and global pool budget. Latest migrations plus entity plus live test schema are evidence.

## Gate 6 — Security aur tenant isolation [P0]

**18.** Verify JWT signature/algorithm/claims/expiry, refresh rotation/reuse/revocation and server RBAC/resource/field permissions. Central FE auth transport, cookie credentials, CSRF, locale, tenant context and single-flight refresh. Synthetic test users: allowed and denied role/user/tenant/branch, cross-resource ID, zero data changes on denial. FE hidden button alone security proof nahi.

**19.** `libraryId`/`gymId` semantics evidence se, assume interchange nahi. Verified identity → server tenant authorization → trusted TenantContext → correct tenant DB. Client header/body/query authority nahi. All tenant reads/writes/joins/aggregates/bulk/raw SQL and applicable branch filters scoped. Master/global exceptions explicitly classified. Missing scope fail closed. Jobs, pools, caches, events, export and retry bhi scope preserve karein.

**20.** Injection, XSS, SSRF, CSRF, web CORS, Helmet/security headers, rate limiting, secret storage, approved encryption, sensitive field masking, upload security, redacted logs/audit and retention. Webhook verify provider signature and replay before processing, provider delivery ID dedup. Incomplete security evidence open rakho.

## Gate 7 — Transactions aur business rules [P0]

**21.** Single-DB UnitOfWork/orchestrator: mutation + required outbox and audit same transaction. Lock/revision and concurrent cases, rollback, 0-row conflict, bounded retry and verified compensation. External network/payment outside DB transaction. Cross-DB flow via approved outbox/saga, no impossible cross-DB ACID claim.

**22.** Every frontend mutation intent generates UUIDv4 `Idempotency-Key` once, same key on retries and new key for new intent. Backend Rule 103: required on duplicate-sensitive, financial, async, offline, communication, bulk and external side-effect mutations. Naturally idempotent backend operation may omit enforcement only where repeated requests cannot duplicate effects. FE sending key remains compatible; never weaken required endpoints. Durable PostgreSQL actor+tenant+endpoint+key uniqueness, payload fingerprint, final response replay, 409 mismatch and concurrency tested. Redis lock is not durable source. No GET key. Signed inbound webhook uses provider event ID, not client UUID.

**23.** Contract-backed seat overlap, shift capacity, locker uniqueness, attendance duplicate, booking, eligibility, membership expiry/renewal/cancellation and resource release test where applicable. Unknown authority/timing/formula open rakho.

**24.** Monetary amounts integer minor units + ISO currency, safe BIGINT conversion, exactly one client display conversion. Applicable immutable balanced double-entry ledger per journal/currency, transactionally correct payment/fee/linked record effects and reversal with prior unpaid state, all-role parity and cross-role read-only oversight per verified contract. No float, double multiplication or hardcoded rate. Reconcile UI, DB, ledger, reports, human-readable exports and historical analytics. UTC timestamps, date-only and tenant IANA business timezone separately verify.

## Gate 8 — Frontend, accessibility aur responsive [P1]

**25.** TanStack Query v5 server state, Zustand transient UI only. Keys role/submodule/tenant/branch/session user/resource/filter as applicable. Mutation uses `isPending`, authoritative response and owner-scoped cache reconciliation. No optimistic success for financial/destructive/permission-sensitive changes. Logout/final 401/user/role/tenant/branch switch clears cache, stores and prevents stale responses from previous session.

**26.** Create/edit/action and non-trivial forms use RHF v7 + Zod. Frontend and backend bounds align. Correct nested field/root errors. Invalid normal submit/next stays clickable, validates current step, reveals/focuses first invalid field, preserves failed input. Pending/unauthorized disables as appropriate. Dirty guards for browser and in-app navigation. Destructive/financial confirmation and type-to-confirm for highly irreversible actions. Matching skeleton, section boundary/retry and not-found routes.

**27.** Preserve branding, dark/light semantic tokens and reduced motion. WCAG 2.2 AA, keyboard/focus trap/restore, error associations, accessible table/combobox, 44×44px touch targets, no hover-only mobile action. Test 320/375/425/768/1024/1440/1920 widths, 200% zoom and 2× translated text. No unintended clipping/overflow. Layer z-10 sticky, z-20 header, z-30 modal, z-40 portal popover, z-50 toast/alert. Do not blindly replace legitimate z-50.

Localize actual FE routes, tabs, lazy views, table, forms, modal/drawer, validation, toast, ARIA, tooltip and applicable export/print strings via submodule `next-intl` EN/HI namespace. Keys, placeholders, plurals, date/number formatting and merge collisions verify. Run actual EN/HI UI and nested language-switch flows when available. Preserve contract-fixed headers and safe backend messages. File presence/hook counts are not proof.

**28.** Search debounce ≥300ms, stable server pagination, >50 unpaginated rendered items virtualized, heavy components lazy loaded, skeleton layout stability and leak/duplicate-request checks. Target route JS <200KB gzipped, initial JS <500KB gzipped, LCP <2.5s, INP <200ms and CLS <0.1. Report actual measured environment and unavailable metrics separately.

## Gate 9 — Infrastructure, portability aur cleanup

**29.** Redis cache TTL/scoped keys + after-commit invalidation, BullMQ worker, durable Redis Streams and transient Pub/Sub, outbox relay, idempotent consumers, bounded retry/backoff/DLQ, distributed scheduler, lock ownership/expiry and safe release. Socket recovery, private async export, approved adapters/circuit breakers/timeouts, health and graceful shutdown. Real external side effects disabled.

**30.** FE and BE strict TS, canonical names and locked dependencies. Each side ≤7 approved infrastructure contract slots per relevant document. FE caps component 300, hook 150, utility 120, store 180, API/type/schema 200. BE controller 200, service 300, repository 200, entity/DTO 150, module 100, utility/mapper 120, documented Rule 75 exception if applicable. A file split is not proof of submodule split. FE doc trio and all 22 sections, BE doc trio and 22 sections, backend `AI_REPAIR_SCOPE.md` and events/dependency map. Verify FE `host-stubs.d.ts`, BE `core-contracts.stub.ts` and manifest against real host contracts when supplied. Standalone stubs do not prove host runtime.

**31.** Delete only proven unused code/files when authorized and needed. Check dynamic imports, routes, DI, workers, consumers, tests and contracts first. Preserve missing/incomplete features, user edits, required directories/.gitkeep, generated inputs and migration history. Record each deletion path, reason and evidence. Re-run affected checks.

## Gate 10 — Final test aur recheck [P0]

**32.** Repo-supported typecheck, lint, build, i18n merge, unit/integration, accessibility and actual UI flows run karo. Real test frontend + NestJS + disposable PostgreSQL/Redis prove mock mode off for business flow. Regression includes permission denial, tenant switch, rollback, retry and approved cross-domain reads. Source/harness/mock/live test DB evidence separately label. Rule 90 SAST, SCA, secrets, typecheck, SQL/entity/migration parity, route+verb parity, UTF-8 no BOM and host stub parity inspect/run when authorized and available. Check FE 14 freeze gates and both FE DoD checklists, BE 14 gates and Rule 113. For applicable web-backed cases, apply backend Rules 112–112D: source inventory, independently-owned Selenium suite, test collection, per-case evidence and required `UI_BEHAVIOR`, `CONTROLLED_FAULT` or `REAL_INTEGRATED` mode. Backend Selenium uses its required `data-testid` locators, while frontend Playwright follows its own accessible-selector priority. Applicable Python API E2E independently checks server auth and tenant isolation. Run approved available suites against disposable test environment. Missing suite, runtime or forbidden external operation remains open, mock-backed UI result cannot pass an integrated case. Required browser/integrated production evidence unavailable ho toh no false release claim.

**33.** Reopen every changed file, review final diff, ownership, data, permissions and feature inventory. Fix introduced regression inside authorized scope, rerun affected checks, update docs and three trackers. Source, local execution, integrated browser+real DB and production readiness separately report karo.

## Three checklists — har gate par save karo

1. **Feature trace** — `Feature ID | UI action / local-only reason | API method/path | Paired backend owner | Controller | Service | Repository | DB table/column or N/A | Actual source (real/mock) | Expected | Actual | Evidence`. Every functional action and applicable backend endpoint ko unique row. Dono directions mein orphan/duplicate map karo.
2. **Rule checklist** — frontend, backend aur integration rule IDs separate. Har distinct condition aur operation ki separate row, evidence, before and after status. Original FE/BE release-gate findings include karo.
3. **Unit tracker** — `Unit ID | Role | Domain | Submodule | Frontend path/status | Backend path/status | DB status | Integration status | Blocker | Evidence`. Stable IDs, changed files, diffs and endpoint counts.

Use existing authoritative tracker where supplied. Otherwise authorized writable location mein working tracker banao. Agar tracker save nahi ho sakta, actual limitation record karo. Har gate par current results preserve karo, user edits overwrite mat karo.

## Fresh full-unit verification [P0]

- Final se pehle current source se inventory dobara banao — unchanged files, nested/alternate states and flows. No sampling. Initial inventory, final source, diff, feature trace, rule table and tracker reconcile karo. UI → backend and backend endpoint → consumer mapping, client-only actions and verified non-UI endpoints separately account karo.
- All applicable EN/HI nested views, errors, modal layering, real committed DB rows, cross-tenant denial and retry effects real available environment mein verify karo. Mock response ko real persistence mat bolo. Har scan hit ko actual source se bug, false positive ya `NOT_VERIFIED` classify karo. Pattern current unit mein search karo. Last fix ke baad affected checks rerun and running checks ke results lo.
- Jab required current-unit source, safe local integrated runtime and evidence complete nahi, unit incomplete. Missing runtime, verified contract or inaccessible dependency ka exact blocker/attempts/owner do. Independent safe work finish karo. Incomplete current unit ko X mein count mat karo and next-unit question mat poochho.
- Jab scope ke sab units individually approved and verified hon, final scope-wide **read-only** reconciliation existing inventory/tracker/evidence se karo. Agar prior proof stale ya galat ho, affected unit reopen, X correct and us unit ke new work se pehle separate approval lo. X=Y ke baad final reconciliation before overall completion.

## Mandatory per-unit report [P0]

Shuru mein **00.01–00.12 and 01–33 = 45 distinct IDs** map karo. Unnumbered P0, 1:1 ownership and applicable original rule IDs bhi map karo. Each separate condition/operation gets unique sub-ID, e.g. `01a`. Existing IDs overwrite nahi. One bug gets one unique bug ID. Original rule-level status and human-readable symbols dono map karo.

`Pehle` and `Ab` separate — ✅ evidence-backed pass, ❌ verified defect remains, ⚠️ incomplete/deferred proof, — not applicable with specific source-backed reason. History preserve. Fix ke baad actual recheck se hi ✅. No partial ✅, assumed pass, file existence or green build as behavioral proof.

Isi chat mein **all expected rows**, including already-correct and N/A, proper Markdown table mein show karo. Gate-wise tables allowed. Total rows = ✅ + ❌ + ⚠️ + —. Missing rows = 0. Possible pending safe fixes = 0 and possible pending authorized checks = 0 before completion. Report missing external evidence, changed paths, unique bugs/fixes, feature parity, actual commands/results, risks and production-readiness limits. Feature trace and unit tracker tables bhi isi chat mein do. For final release, any unexecuted required FE/BE/runtime gate remains open. If packaging an intermediate checkpoint is separately requested, apply original FE Tier A and truthful PARTIAL naming and list deferred checks. A partial archive does not make the integration unit complete or production-ready. File-only report, code block ya “baaki sab sahi” rows ka substitute nahi.

**X/Y submodules finished.**

**Unit N (`actual frontend path` + `actual backend path`) — Kaam poora hua / Kaam abhi adhoora hai**

| ID / original rule | Checkpoint | Jaancha? | Pehle | Kya fix kiya | Saboot (file:line ya test result) | Ab |
|---|---|---|---|---|---|---|
| Actual ID | Actual condition | Haan/Nahi | Actual status | Actual change or reason | Actual evidence | Actual status |

Placeholder ko actual evidence se replace karo. Blocker ho toh current incomplete, X unchanged, missing proof/attempts/owner record, and no next-unit question. Current complete aur next pending ho toh actual stable ID/path `haan ka intezaar` save karo, three tables aur full checklist dikhao, **X/Y submodules finished.** dobara likho aur last line mein ye exact question actual values ke saath poochhkar ruk jao.

Kya main **Unit <agla ID> (`<agla exact path>`)** ke ye fixes lagakar verify karun?

Ye next unit ke approval ke baad uska audit, evidence-backed fixes aur recheck authorize karta hai. Question ke waqt next unit ke defects already known claim mat karo. Clear `haan`, `NEXT` ya exact unit ke naye instructions par hi next unit shuru karo. X=Y aur final scope reconciliation complete ho toh no next question.

## Execution checklist — current unit

Ye Markdown checkboxes summary hain. `[x]` sirf actual supporting sub-rows and evidence ke baad. Unavailable evidence par unchecked + reason. `N/A` sirf source-backed applicability reason ke saath, falsely tick nahi. Har condition ka detailed table mandatory hai. Checkbox viewer ke hisaab se clickable ho sakta hai, warna `[ ]` ko `[x]` edit karo. Checkbox akela proof nahi.

### P0 workflow and scope

- [ ] `P0-A` — Governing rules, approved scope and actual stack verified.
- [ ] `P0-B` — Exact FE/BE pair, stable unit ID, X/Y and approval verified.
- [ ] `P0-C` — Current-unit 1:1 endpoint ownership plus direct/indirect FE/BE import, re-export, DI and proxy boundaries evidenced.
- [ ] `P0-E` — Every current-unit integrated business data flow uses real paired API and test DB with FE/BE mocks, stubs and fallback paths disabled.
- [ ] `P0-D` — No production side effects and test targets confirmed disposable.

### Gate 0 — setup, migrations and real flow

- [ ] `00.01` — Repo scripts, lockfiles, env and actual stack.
- [ ] `00.02` — Disposable PostgreSQL/Redis target and test identity.
- [ ] `00.03` — Migration discovery, ownership, registry and history.
- [ ] `00.04` — Fresh master/tenant chains and safe seeds.
- [ ] `00.05` — Previous-schema upgrade on separate test DB.
- [ ] `00.06` — Live test schema/catalog and constraint parity.
- [ ] `00.07` — Real frontend/backend/worker boot, auth and mocks off.
- [ ] `00.08` — SQL and QueryBuilder clauses verified against schema.
- [ ] `00.09` — Cross-owner read, joins, scope and aggregate correctness.
- [ ] `00.10` — Real API paths, filters, pages and writes on PostgreSQL.
- [ ] `00.11` — UI → API → committed DB → fresh API → reloaded UI.
- [ ] `00.12` — Root-cause repair and affected integration retests.

### Checkpoints 01–33

- [ ] `01` — Before inventory of pages, actions, endpoints and owners.
- [ ] `02` — Feature, permissions and tests preserved.
- [ ] `03` — Old/new route and behavior mapping.
- [ ] `04` — Every applicable UI action has a verified outcome.
- [ ] `05` — No empty handlers, fake success or broken handoffs.
- [ ] `06` — All async, denied and error states handled safely.
- [ ] `07` — No mock/demo/fallback business data in live integrated or production FE flows; required isolated test mocks preserved.
- [ ] `07a` — Every current-unit data request and displayed value mapped to real paired backend and isolated DB evidence.
- [ ] `07b` — Failure, timeout and reload cannot activate mock fallback or fake success.
- [ ] `08` — Backend failures, empty and zero distinguished.
- [ ] `09` — PostgreSQL/storage ownership and transient UI/cache.
- [ ] `10` — Committed state survives reload and failure does not partially write.
- [ ] `11` — Frozen API method, full path, controller owner, DTO and contract parity.
- [ ] `11a` — No sibling business API via copied URL, dynamic path, proxy or wrapper, including lookup/composite actions.
- [ ] `11b` — No FE/BE direct or indirect sibling business imports, re-exports, facades or DI injections.
- [ ] `12` — Every UI field/KPI mapped to real data source.
- [ ] `13` — UI → API → guards/service/repo/DB → response chain.
- [ ] `14` — Filters, sorting, identity and pagination parity.
- [ ] `15` — Table ownership, DB boundaries and schema integrity.
- [ ] `16` — Safe forward migrations, registration and recovery.
- [ ] `17` — Scoped parameterized SQL, transactions and queries.
- [ ] `18` — JWT, auth, permissions and denied test identities.
- [ ] `19` — Tenant context, DB routing and tenant/branch isolation.
- [ ] `20` — Security, secrets, CORS, privacy and webhook checks.
- [ ] `21` — Atomic transaction, outbox and concurrency.
- [ ] `22` — Frontend and backend idempotency, retries and side effects.
- [ ] `23` — Applicable resource, lifecycle and capacity rules.
- [ ] `24` — Currency, ledger, reversal, analytics and timezone.
- [ ] `25` — Tenant-safe Query cache and UI state management.
- [ ] `26` — RHF/Zod, validation, dirty guards and recovery.
- [ ] `27` — Theme, accessibility, responsive and EN/HI UI.
- [ ] `28` — Performance, pagination, virtualization and metrics.
- [ ] `29` — Redis, queues, events, locks, exports and observability.
- [ ] `30` — Naming, line ceilings, docs, stubs and portability.
- [ ] `31` — Only proven authorized cleanup with evidence.
- [ ] `32` — Real integrated tests, quality gates and release evidence.
- [ ] `33` — Final diff, feature reconciliation and regression checks.

### Original frontend 14 delivery freeze gates

- [ ] `FE-G01` — No critical broken flows or data integrity defects.
- [ ] `FE-G02` — No major architecture or isolation violations.
- [ ] `FE-G03` — Semantic CSS token mapping verified.
- [ ] `FE-G04` — No hardcoded colors or rogue CSS.
- [ ] `FE-G05` — No forbidden semantic background opacity.
- [ ] `FE-G06` — URL config and 1:1 endpoint ownership.
- [ ] `FE-G07` — Non-generic feature map.
- [ ] `FE-G08` — TanStack Query v5 compliance.
- [ ] `FE-G09` — React Hook Form v7 and Zod compliance.
- [ ] `FE-G10` — Zero unauthorized barrel files.
- [ ] `FE-G11` — Scope integrity and changed files.
- [ ] `FE-G12` — Tenant scope and cache isolation.
- [ ] `FE-G13` — Complete loading, empty and error states.
- [ ] `FE-G14` — Integration guide, re-audit and applicable harness/E2E.

### Original backend 14 release gates

- [ ] `BE-G01` — Canonical four-tier hierarchy.
- [ ] `BE-G02` — Business depth and allowed exceptions.
- [ ] `BE-G03` — Sibling isolation firewall.
- [ ] `BE-G04` — WET business vs DRY infrastructure.
- [ ] `BE-G05` — Dual-layer tenant isolation.
- [ ] `BE-G06` — Discriminated API response envelope.
- [ ] `BE-G07` — HTTP status enum in source.
- [ ] `BE-G08` — Standalone harness and seeder.
- [ ] `BE-G09` — Eight-state mock catalog.
- [ ] `BE-G10` — Core stubs and ≤7-slot manifest.
- [ ] `BE-G11` — Idempotency, concurrency and production safety.
- [ ] `BE-G12` — Documentation trio and AI repair scope.
- [ ] `BE-G13` — Local secure RAG projection.
- [ ] `BE-G14` — CI portability and purpose-specific web/integrated readiness.

### Final and approval

- [ ] `FINAL-A` — Fresh complete inventory and every functional action reconciled.
- [ ] `FINAL-B` — 45 IDs, P0 rules, three tables and evidence rows complete.
- [ ] `FINAL-C` — Possible pending safe fixes/checks and missing rows are zero.
- [ ] `FINAL-D` — Real integrated runtime and any unavailable evidence honestly reported.
- [ ] `FINAL-E` — X/Y reconciled and next unit waits for explicit approval or final scope is verified.

[END — FRONTEND+BACKEND INTEGRATION]
