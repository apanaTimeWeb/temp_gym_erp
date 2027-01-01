# BACKEND — HAR MESSAGE PAR AUDIT, FIXES AUR DOBARA JAANCH

Scope = [role / domain / submodule / exact path]
Current instruction = [audit / continue / next / status]
Evidence available = [backend source / verified backend contract / optional read-only frontend contract / local test infrastructure]
Expected stack = NestJS, TypeScript, TypeORM, PostgreSQL, Redis, BullMQ, JWT, Redis Streams
Governing document = `BACKEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md`

## Is repeat prompt ka purpose

Is file ko har message mein active backend unit ke saath use karo. User ke diye hue scope aur latest instruction se placeholders bharo. Agar actual path ya contract evidence available nahi hai toh unknown record karo, naam guess mat karo. Original backend document ko session mein saath rakho aur is file ke saare applicable checkpoints ke saath uske currently defined numbered, lettered, extended, structure, release aur evidence rules bhi dekho. Ye condensed reminder original document ka substitute nahi hai. Examples ko project facts mat maano. Exact source, contracts aur scope ke bina route, database table, permission, amount, role ya behavior invent mat karo.

`superadmin`, `admin`, `manager`, `trainer`, `member` jaise roles containers hain. Ek baar mein unke andar sirf ek approved autonomous backend submodule audit/fix/recheck karo. Conversation Roman Hinglish mein aur paths, commands, code, evidence labels aur IDs English mein rakho.

## Scope aur execution boundary [P0]

- Sirf authorized backend source, local migrations, local tests, docs aur explicitly authorized wiring badlo. Frontend source/requirements/contract agar supplied hain toh read-only inspect karo. User sirf backend deta hai toh frontend file maangna ya available hone ka assume karna zaroori nahi, backend-owned verified frozen contract snapshot aur available evidence pehle dekho. Usmein gap ho toh exact missing mapping/status record karo. Frontend changes ya frontend testing mat karo. No RBG planning, external Python API E2E creation/execution, Selenium creation/execution, production DB operations, real customer communication, real payment ya unauthorized dependencies. Actual test backend source changes ko production par run mat karo.
- Original Rules 27, 112–112D, 113 aur release Gate 14 ke API E2E/Selenium requirements applicable hon toh unhe erase ya `NOT_APPLICABLE` mat karo. `NOT_APPLICABLE` tabhi jab source-backed criteria se sach mein applicable na ho, sirf scope restriction ya unavailable runtime ki wajah se nahi. Ye current task mein **out of authorized execution scope** hain. Source, API runtime aur browser/integrated production readiness alag report karo. `BACKEND_LOCAL_COMPLETE` aur `INTEGRATED_RELEASE_NOT_VERIFIED` sirf task/readiness labels hain, original canonical rule-level compliance statuses ka substitute nahi. Forbidden suite chala kar unhe pass mat batao. Contract-defined production release ke liye required verification owner aur missing evidence do. Frontend source absent ho toh exact gap record karo.
- Har gate se pehle original document ka corresponding current section check karo. Original document absent/unreadable ho toh uska exact missing evidence aur affected rules record karo. Available source par independent safe work continue karo. Original rules read hone ka false claim mat karo. Priority — security/privacy/authorization/tenant isolation/legal/data integrity → DB constraints, backward compatibility aur transactional integrity → explicit scope aur verified contracts → backend architecture → supplied execution rules → verified frontend behavior/contracts → module documentation → existing conventions. Unresolved source contradictions `SOURCE_CONFLICT`, contract incompatibility `CONTRACT_CONFLICT` aur missing evidence `NOT_VERIFIED` ya `BLOCKED_BY_SUPPLIED_SCOPE` with exact impact. No fabricated compliance, coverage, implementation, owner, SQL schema ya runtime output.
- Existing `package.json`, lockfile, scripts, installed framework/driver major version aur project config inspect karo. Unapproved dependency ya upgrade mat add karo. Allowed non-conflicting existing legacy dependency ko sirf registry mein absent hone se replace mat karo. Banned competing stack ko `STACK_CONFLICT` record karo. NestJS/TypeORM rules NestJS ke liye hain. Framework evidence unclear ho toh `FRAMEWORK_NOT_VERIFIED`.
- Structural defects pehle. Current scope mein verified safe fixes actual code mein karo. Current feature aur user edits preserve karo. Missing runtime host ko fabricate mat karo. Available local work aur checks continue karo. Sirf security-sensitive ambiguity, missing product/owner decision, unauthorized scope/dependency ya irreversible action par affected workstream roko. Current unit ka independent work continue karo.

## Ek baar mein ek submodule [P0]

- Scope user ya verified tracker se lo. Last modified folder se guess mat karo. Tree, registration, routes aur tracker se verified units, stable IDs, exact paths aur order nikaalo. Ek approval = ek submodule. Scope roster banana sibling unit ka audit nahi hai. Doosre unit ka audit, planning, dedicated test, fix ya background work shuru mat karo. Current unit ke necessary shared contract aur dependency evidence hi padho.
- First selection mein user-selected unit pehle, otherwise verified scope order ka first pending. Agar current unit abhi open hai toh `NEXT` current unit ka kaam resume karta hai, next unit authorize nahi karta. Agar current unit complete hai aur exact next unit approval ke liye pending hai, tab user ka clear `NEXT` usi single next unit ki approval hai. Resume par current ka unfinished authorized work complete karo. Purani approval se next unit auto-start nahi. `NEXT` incomplete unit skip karne ki approval nahi hai. Agar status poocha hai toh actual status do, usse next approval mat samjho.
- `Y` = selected scope ke unique submodules. Exact single unit scope mein `Y=1`. `X` = current approved backend-local scope ke saare required, applicable checks aur evidence ke saath complete unique units. Source-only check se local runtime pass nahi. Frontend testing, external Python E2E aur Selenium is task mein excluded rahte hue production readiness ke liye open rah sakte hain, agar user ne unki execution authorize nahi ki. `X + open = Y`. Unknown path/count `?` plus reason. Har gate par authorized writable `BACKEND_RULE_CHECKLIST.md` working tracker save karo, existing tracker aur IDs preserve karo. Har condition par stable sub-ID aur linked evidence rakho, actual saved state ke bina persisted claim mat karo. Split/reopen/new scope par old → new mapping, reason aur revised count record karo. Sibling write scope ki separate approval required hai.
- Har safe in-scope defect fix → failed case and relevant regression rerun → tracker update → fresh check. Source-only, local unit, disposable real-PostgreSQL, Redis/jobs aur integrated external E2E ko alag evidence label karo. Green build, fixture output ya test file presence se runtime/security compliance claim mat karo.

## Strict 1:1 ownership [P0]

Frontend role → domain → autonomous submodule → paired backend domain → paired autonomous submodule → owned controller/endpoint mapping check karo jab verified evidence supplied ho. Har operation ka method/path → guard and tenant context → DTO → local service/orchestrator → owned repository → actual scoped query → mapper → response trace karo. Prefix match enough nahi. Frontend/source absent ho toh pehle backend-owned verified frozen contract snapshot dekho. Jitni 1:1 mapping actual source/contract se prove ho utni record karo. Baaki `NOT_VERIFIED` / `BLOCKED_BY_SUPPLIED_SCOPE` rahe. Missing frontend files, route ya controller invent mat karo.

Sibling `@Module`, internal service, repository, business DTO/helper, direct HTTP/proxy dependency forbidden. Composite operation owning submodule ke verified contract par. `libraries_overview` ko sibling `users/directory` par dependent mat banao. Is task ka user rule sibling lookup ko forbid karta hai. Platform-wide shared infrastructure/lookup contract dikhe toh uski actual owner classification aur supplied backend rules verify karo. Sirf `lookup` naam dene se sibling business endpoint allow nahi hota. Is exception ki verification ke liye frontend architecture document assume ya require mat karo.

Verified same-DB read-only joins aur same-DB physical FKs allowed hain. A genuine cross-domain atomic workflow ke liye approved boundary aur published interfaces use karo, sibling internal imports nahi. Cross-domain effects outbox/domain events se. Every physical table ka ek registered owner. Direct sibling-owned table writes default mein forbidden hain. Jahan verified owner contract, explicitly approved workflow boundary aur writable scope isse allow kare, Rule 39A/39B, Rule 92 aur affected ownership ko saath dekhkar authorization/documentation verify karo. Approved boundary ke bina no write. Cross-DB physical FKs ya single DB transaction ka false claim forbidden.

## Gate 1 — Feature preservation

**01.** Endpoints, methods, request/response fields, permissions, formulas, flows, jobs, events, DB ownership aur incomplete features ki before inventory banao. Registration aur source compare karo. Real source aur actual flow se inventory complete karo.

**02.** Existing endpoint, feature, method, entity, consumer field ya genuine test delete, disable, hide, comment ya weaken mat karo. Partial feature ko safe approved scope mein complete karo. Valid guards, constraints and access restrictions preserve karo.

**03.** Production fake data/success, empty handler, swallowed exception, silent DB error → empty/zero/success aur RAM-only business persistence remove karo. Genuine empty, zero and false correct rakho. Approved non-production stub real service ke roop mein present mat karo.

**04.** Verified business calculation, eligibility, state transitions, expiry, cancellation, renewal, availability, invalid/null/blank/negative and boundary cases source and contract se verify karo. Unknown formula/side-effect guess mat karo.

## Gate 2 — Structure aur isolation [P0]

**05.** `src/backend-{role}/{role}-modules/{role}-{domain}/{submodule}/`, kebab-case, `{role}-core/` pure infrastructure aur `{role}-modules/` verify karo. Domain root pure `{role}-{domain}.module.ts`, master docs, dependencies map, permitted collections aur submodules. Submodule root registration, `AI_REPAIR_SCOPE.md`, doc trio, `contracts/` aur allowed prefixed category folders. `members-directory/directory-services/admin-members-directory-...` pattern follow karo. Required controllers/services/repositories/dto/types/constants/exceptions/domain/mappers/tests (`unit`, `fixtures`, `harness`) aur `contracts/`; locales/jobs/adapters/migrations/seeds applicability par. Required empty `.gitkeep` preserve karo. No root business code, generic business buckets ya nested business submodules. Framework leaf exceptions follow karo.

**06.** Rule 0I ke five gates — frontend route/tab if available, independent entity/lifecycle, counted source files, standalone tests, DI/sibling isolation. Target 5–20 source files, docs/.gitkeep/JSON manifests exclude. <3 action/utility nano modules forbidden. >25 source files **and** 3+ distinct entity lifecycles par qualifying sibling split, unless separately applicable Domain Promotion Law requires dedicated domain. Sirf count se cohesive workflow mat todo. 3+ complex independent workflows/entities/API contracts par promotion separately check karo. Actual counts, lifecycles, affected routes/contracts, decision aur required scope record karo. Safe approved split khud karo. Out-of-scope split ya conflicting requirements ko unresolved rakho.

**07.** Business DTOs, services, repositories, mappers, helpers, constants, tests aur fixtures module-local WET. Auth, logger, tenant context, routing, envelope aur outbox plumbing DRY approved host core. Host → role → domain → feature registration and DI verify karo when supplied. Feature `forFeature()` use kare. Feature `forRoot()`/`forRootAsync()`, new global pool, Redis ya config bootstrap nahi. No unrelated business imports, injection, cycles ya unauthorized barrels. Rule 84 ke narrow `-export.ts` wording ko applicable scope, current precedence aur direct-import isolation ke against check karo, conflicting instructions invent karke resolve mat karo.

**08.** `AI_REPAIR_SCOPE.md`, `contracts/core-contracts.stub.ts`, `required-core-contracts.json`, emitted/consumed events aur ≤7 approved core slots. Host actual signatures supplied hon toh parity test; stubs se host runtime verified mat bolo. Standalone compile and harness where available. `{submodule}-backend-feature.md` YAML + all 22 sections (20 harness, 21 portability, 22 deliverables), specific forbidden doc, frozen contract doc, domain dependency graph aur docs freshness. Rule 19 ka 10/10 portability score separately prove karo.

## Gate 3 — API, validation aur contracts [P0/P1]

**09.** Rules 67/82A — available frozen frontend UI Data Requirements, method/path, request/response DTOs, fields, nullability, nested data, filters, lookups, KPIs, charts, details aur Swagger ko source se trace karo. Global DB ownership upfront, active dependency-ready submodule contract progressively freeze. Frozen contract ya available evidence missing ho toh verify-only gap document karo. Public fields/routes/requirements one-sided change mat karo. UI-required fields ke liye real source/derivation do, fake KPI/trend/lookup mat banao.

**10.** `class-validator`/`class-transformer` DTOs: path, query, nested arrays, UUID, enum, optional/null, dates, length/range, email/phone/PIN/password where applicable. Global ValidationPipe `transform`, `whitelist`, `forbidNonWhitelisted`. Reject mass assignment. Verified client page/lookup limit, filter wire enum and DTO ceilings align karo. Required validation ka documented safe error mapping test karo.

**11.** Thin versioned command/query controllers, typed exceptions, global response interceptor/filter and `HttpStatus` enums. JSON `ApiResponse<T>` — success/message/requestId/typed data, paginated top-level meta; failure data=null, error, errorCode, statusCode and validationErrors only for applicable validation failure. Validation/auth/permission/not-found/conflict/timeout/internal errors distinguish karo. No raw entities, SQL, secrets, stack ya unsafe exception detail in client/logs/events. RAG markdown exception Rule 117 ke hisaab se. API docs use verified contracts, no invented routes.

**12.** Server-side pagination, search, allowlisted sorting/filtering, correct total, 1-based page and canonical PaginationMeta. Explicit bounded lookup exception non-paginated ho sakta hai. GET `?format=rag` local mapper ke through applicable query endpoints mein, RBAC/tenant/serialization/masking inherited. Normal JSON envelope unchanged. Proven source ke bina real API contract claim nahi.

## Gate 4 — Security aur multi-tenancy [P0]

**13.** Verified JWT algorithm/key/signature, expiry, issuer, audience, purpose/claims; allowlist configured algorithms aur approved key management use karo, token claims ko verification se pehle trust mat karo; approved secure password hashing and recovery. Short-lived access token, rotated hashed refresh tokens, reuse detection, device-session and global revocation where applicable. Login rate limit/lockout, security-sensitive actions and privileged access negative tests. Secrets logs ya examples mein nahi.

**14.** Server-side RBAC and resource ownership for HTTP and trusted application-policy context for jobs, consumers, schedulers, WebSockets, webhooks and exports. Per-role, user, resource, tenant, branch allow/deny and hidden field checks. UI hiding ko authorization evidence mat mano.

**15.** Tenant key source existing verified session, TenantContext, migration and entity se identify karo. `libraryId` aur `gymId` ko semantics/evidence bina interchangeable mat banao. Authentication → server tenant authorization → trusted context → database routing. Client header/body/query ya unverified claims authoritative nahi. Missing/null/invalid tenant context par fail closed. Platform tenant selection ka authorized signed context verify karo.

**16.** MASTER_DB vs TENANT_DB ownership/routing and independent migration targets. Tenant-owned queries par trusted gym/tenant predicate, branch scope par branchId bhi. Insert ownership trusted context se. Reads, updates, deletes, joins, aggregates, raw SQL, bulk, cache, job/event, export and idempotency scope check karo. Master/global entities ki documented scope exceptions preserve. Cross-tenant and cross-branch denial tests, pools and stale context isolation verify karo.

**17.** Parameterization, allowlisted sort/filter, SSRF protections, size limits, rate limits, approved security headers, exact web CORS origins, applicable cookie CSRF, server-side authorization, secrets, encryption at rest, PII redaction, audit trail, retention and lawful erasure check karo. Native CORS ko authorization control mat maano. Logs/traces mein raw payload, credentials ya sensitive PII mat daalo.

## Gate 5 — Database, migration aur SQL [P0]

**18.** Rule 39A/39B — table owner, master/tenant location, verified read-only joins/events/logical references and schema constraints map karo. Entity, migration, DTO, pure domain and mapper alag. Typed relational queryable fields, NOT NULL/defaults, enums, PK/FK/UQ/CHECK/index/relationship/cascade and explicit ≤63-byte names check karo. Same DB FK, cross-DB indexed logical UUID only. PostgreSQL constraint/index identifiers 63 bytes se kam ya barabar hon aur exact deterministic names migration/entity evidence se verify hon. Operational soft delete and exclusion. Append-only `events_log` and `ledger_entries` par deletedAt/soft delete nahi. Retention/legal exceptions follow karo.

**19.** Kisi DB command se pehle actual connection target, database name, host, current environment aur disposable test identity verify karo. Secrets output ya logs mein mat dikhao. CLI test commands sirf explicitly confirmed disposable instance ko point karte hon. Sirf dedicated disposable local test MASTER_DB/TENANT_DB par ordered registry and required tenant migrations/seeds chalao. Production ya user existing DB kabhi reset/drop/migrate mat karo. Missing disposable DB par safe static work continue aur dynamic proof open rakho. `synchronize:false`, migration ownership, no orphan registration, immutable applied migration history, forward fixes, two-phase compatibility/backfill and recovery strategy check. Fresh empty + representative previous-schema upgrade paths par actual run and repeat-safe permission seeds verify karo. Irreversible changes owner-approved and guarded hon.

**20.** Undefined/null/empty identifiers aur criteria se accidental unscoped query/mutation roko. Affected rows, scoped existence check, 0-row `404` vs state/revision conflict `409`. Transaction manager binding, rollback, release, DataSource ownership and cleanup verify karo. Missing transaction infrastructure ko silently fake mat karo.

**21.** Actual latest registered migrations + entity + optional live test catalog ke against SQL `SELECT/INSERT/UPDATE/DELETE`, aliases, JOIN, CTE, WHERE, ORDER BY, enum casts, ON CONFLICT and RETURNING columns. No guessed columns or proposed architecture docs as schema. Parameterize values, allowlist dynamic identifiers. Static SQL parity and real PostgreSQL schema integration alag evidence. Static audit latest registered migrations ka chronological `up()` history consider kare, rename/drop samjhe, entity decorator parsing actual form ke saath kare. Type, nullability, defaults, FK, unique aur index parity real PostgreSQL catalog se verify karo; regex-only check ko PostgreSQL runtime proof mat bolo. N+1, count correctness, duplicates, useful indexes, bounded timeout and total multi-tenant pool budget check. Local repository owns SQL. Rule 7: 5+ query methods par concern-wise split, method-level fragmentation nahi.

## Gate 6 — Concurrency, state aur financial integrity [P0]

**22.** Approved orchestrator/UnitOfWork owns single-DB multi-step transaction. Data mutation, required audit record and outbox atomic hon jahan verified architecture/contract demand kare. Event envelope ka eventId, eventName, eventVersion, tenantScope, aggregateId, occurredAt, correlationId and payload verify karo. Critical mutation + versioned outbox row same commit. Redis Streams relay and idempotent consumers with at-least-once semantics. External API/payment call open DB transaction ke bahar. Master↔tenant distributed transaction claim mat karo. Locks, revision predicates, ordering, 0-row semantics, deadlocks, bounded retries and applicable compensation test karo.

**23.** Rule 103 mutation classification — naturally idempotent / key-protected / explicitly non-retriable. UUIDv4 idempotency key for duplicate-sensitive, financial, communication, bulk, async, offline and external side-effects. Durable PostgreSQL unique actor + tenant scope + endpoint + key, fingerprint, final status/response replay and mismatch `409`. Null/optional scope ki DB uniqueness semantics test karo taaki same logical key duplicates na bana sake. Fingerprint canonical contract se banao aur retry par original key preserve karo. Redis lock race prevention hai, durable source nahi. Concurrent retry/crash behavior, accepted header variants, provider idempotency where supported. GET par key nahi. Signed inbound provider webhooks ke baad provider event/delivery ID dedup; client key mat maango.

**24.** Verified contracts mein applicable seat overlap, capacity, locker uniqueness, shift timing, eligibility, attendance duplicates, expiry/renewal/suspension, cancellation and resource release independently check karo. Missing domain rule ko fabricate mat karo.

**24a.** Inventory, actions, query results aur tests ko same verified record ID se reconcile karo. Rule 67 ke contract freeze aur table-owner evidence ke bina allocation authority, release timing ya expiry scheduler assume mat karo.

**25.** Integer minor units and ISO-4217 currency, no money floats, BIGINT precision safety and realistic values. Applicable immutable double-entry ledger: DEBIT=CREDIT per journal/currency, positive amounts, ledger source of truth, approved cached balance projection only. For actual contracted payment/renewal/refund workflows verify owned records, dues carry-forward, linked fee/promise status and balanced journal atomically within a single DB. Reversal restores all proven side-effects and posts reversing journal, duplicate reversal is conflict. Promotion checks active/window/quota/applicability under lock when applicable. UI handoff keeps actual resource IDs. Unknown rules/authorities remain open.

**25a.** Jahan verified workflow mein applicable ho, payment reversal par original collected principal + fee/surcharge/penalty ka complete effect restore karo. Linked fees ko unke actual prior unpaid/partial state mein lao, payment link/paid timestamp clear karo, redeemed coupon use count safely adjust karo, aur reversal journal post karo. Renewal mein old unpaid due carry forward aur verified old active record close karo. Permission ke anusar supervisory read-only financial oversight aur real entity-ID handoff ko contract se map karo. In details ko absent workflow par invent mat karo.

**26.** Immutable historical transitions and real source provenance for analytics. Each KPI/chart/report ke liye `events_log`, `ledger_entries` ya current read model ka verified authoritative source document karo. Rule 114 ke 3–6 balanced dashboard sections ko frozen API contract aur actual use-case ke saath reconcile karo, arbitrary endpoints invent mat karo. Settled revenue, approved expenses, finalized refunds, all breakdown/time buckets and individual payment methods consistently reconcile to verified domain contract. No fabricated rate × count or guessed status. UTC timestamps, ISO wire format, date-only `YYYY-MM-DD`, tenant IANA business timezone, cutoffs and scheduled times separately verify karo.

## Gate 7 — Distributed systems aur reliability [P0/P1]

**27.** Redis cache, BullMQ background jobs, Redis Streams durable events and Redis Pub/Sub ephemeral fan-out roles alag. Versioned 8-field outbox envelope and event registry/dependency docs, tenant context, consumer validation, at-least-once dedup, retries/backoff/DLQ and crash recovery. Distributed scheduler plus idempotent job. Redis production fail-fast; no dev noop claimed as production runtime.

**28.** Deterministic cache keys including applicable tenant/branch/user/resource, TTL and explicit after-commit invalidation. Rollback par invalidation na ho. Redis errors, stale entries, lock token ownership, TTL, renewal/fencing where required and safe release check karo. Redis GET `HIT/MISS/BYPASS` aur idempotency `IDEMPOTENCY_HIT` ko alag rakho.

**29.** Approved external adapters, centralized `TIMEOUT_CONFIG`, endpoint SLA tier and aligned critical-path budget, bounded retry and circuit-breaker behavior. API auth/CRUD/heavy work ke SLA evidence report karo, unavailable measurement ko verified mat bolo. Provider-documented webhook signature and replay verification before processing. Central validated environment and single `.env.example` parity, structured redacted logging, request/trace/span IDs, metrics, health live/ready/deep and graceful shutdown. Record security-human-review requirements at merge, local safe work continue.

**30.** Active backend locales `en` aur `hi` only unless verified project activation differs. Critical notification/chat pehle DB + outbox atomically persist, phir realtime fan-out. Applicable uploads: MIME, size, UUID object key, private storage, resumable/pre-authorized flow, ownership/checksum and pending/processing/ready/failed states. Async authorized tenant export, retention hierarchy, durable notification saved + outbox before realtime fan-out. Mobile compatibility/version window, offline deltas/tombstones/conflicts, push device session lifecycle and tenant timezone when in scope. Module-local EN/HI keys, `Accept-Language`, actual response and fallback/interpolation. Stable machine codes translate mat karo. Real external effects prohibited.

## Gate 8 — Code, tests aur recheck

**31.** Strict TypeScript, explicit return types, no unsafe `any`/suppression, direct absolute configured imports and ESM-compatible specifiers, capability folder/full role+submodule names, no cycles. RESPONSIBILITY + FLOW comments, accurate JSDoc and current docs. Rule 75 ceilings controller 200, service 300, repository 200, entity/DTO 150, module 100, mapper/utility 120. Apply documented Rule 75 exception, ≤1.5× only with required justification/review date. No arbitrary transaction-destroying split. Rule 77 dependency guard.

**32.** Meaningful local unit and integration tests: success, validation, auth/tenant denial, not-found, business invariants, rollback, concurrency/idempotency, retries, domain mapping and safe error behavior. Local standalone harness and 8 scenarios `ACTIVE`, `EMPTY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVER_500`, `TIMEOUT`. No fake assertions, skipped weakening, mocked-away tested behavior or stale build specs. Actual local execution output aur fixture-only proof distinguish karo. External Python E2E/Selenium out of this task per scope.

**33.** Available repo-supported backend-local typecheck, lint, build, unit, local integration, isolated PostgreSQL/Redis, migration, schema and contract checks chalao. Use safe disposable infrastructure only. Rule 90 SAST/SCA/secrets/type/SQL parity/route-method parity/encoding + host-stub parity and committed CI invocation inspect karo where supplied. Check 14 backend release gates separately from actual runtime. Human CODEOWNERS/security impact review at applicable merge stage. Host dependency absent ho toh local integration boundary, evidence gap and owner record karo. Static code pass ≠ real DB/Redis/browser pass.

**34.** Changed files reread, old vs new feature inventory, actual execution paths, access boundaries, ownership, DB integrity, failure behavior, regression evidence and final diff reconcile karo. User changes preserve. Update local feature/contract/dependency docs and `BACKEND_RULE_CHECKLIST.md`. Keep source readiness, runtime status, delivery status and production readiness separate. Applicable integration guide and truthful partial delivery labels/physical ledgers when a delivery is authorized. No unrequested RBG planning.

## Fresh verification and reporting [P0]

- Current source se full inventory phir banao, including unchanged files, nested paths, alternate branches, every registered endpoint, queries, jobs, events, exports, auth/tenant denial, errors and retry effects. No sampling. Every scan hit ko source se bug, false positive ya unresolved classify karo. Pattern ko poori current unit mein check karo. Final edit ke baad impacted checks phir chalao. Fixtures real PostgreSQL persistence ka proof nahi.
- Required safe in-scope fixes and available checks complete hone tak repeat. Required in-scope local backend runtime proof missing ho toh unit incomplete aur X unchanged. Backend-local unit ke saare required checks pass hon, par sirf explicitly prohibited external Python E2E/Selenium/frontend testing pending ho, toh unit ko `BACKEND_LOCAL_COMPLETE` gino aur `INTEGRATED_RELEASE_NOT_VERIFIED` alag dikhao. User ka scope agar production release evidence explicitly require karta ho, toh us scope ko complete mat bolo. External Python E2E, Selenium aur frontend testing is instruction ke under run mat karo. Unke production release evidence ko open rakho. Backend-local source/runtime progress aur integrated production readiness separately report karo. Current approved scope ke completion ko production certification mat bolo.
- Minimum evidence by category verify karo. Structure → actual tree/import graph/registration. API → route, DTO, serializer, errors and tests. Auth → guards/policy, resource and tenant scope, denial tests. Database → entity, registered migrations, constraints, repository/query and actual isolated run where required. Async → commit/outbox ordering, consumer and retry evidence. Cache → scoped key, after-commit invalidation and test. Missing host dependency par local module behavior aur host integration evidence separately report karo. Host absent hone se host exists ya secure hai assume mat karo. Original document ke unavailable-infrastructure paragraphs mein status ke liye inconsistent wording mile toh affected claim par `SOURCE_CONFLICT` / `NOT_VERIFIED` with exact section evidence do. Verified local integration point ko uski limited scope mein report karo, overall host compliance claim mat karo.
- Original 14 release gates ko individual rows mein map karo — hierarchy, depth, sibling isolation, WET/DRY, dual tenant isolation, canonical envelope, status enums, standalone harness, 8 scenarios, host stubs/≤7 slots, safety guards, docs trio, local RAG and CI/portability with applicable web readiness. Per gate actual evidence and scope do. Source-only pass ko integrated production pass mat bolo.
- Scope ke har unit ko separately approved and verified karne ke baad final **read-only** scope-wide reconciliation. Is reconciliation mein roster, prior tracker aur recorded evidence milao. Doosre unit ke liye naya audit, test ya repair approval se pehle mat chalao. Earlier proof stale/incorrect ho toh unit reopen, X correct aur us unit par kaam se pehle separate approval lo. Final scope reconciliation ke baad hi all-done claim.
- Agar provided `BACKEND_RULE_CHECKLIST.md` available ho toh existing file/working copy ka actual authoritative location aur version verify karo. User edits preserve karke same active tracker update karo, bina bataye naya conflicting tracker mat banao. Available na ho aur authorized scope mein tracker likhna allowed ho toh naya banao. Tracker external ho ya write denied ho toh limitation and required owner action report karo. `BACKEND_RULE_CHECKLIST.md` working tracker mein 01–34 ke 34 IDs, all unnumbered P0 and applicable original rules map karo. Har distinct condition/operation ki apni row and unique sub-ID. Ek bug ko ek ID se count karo. Har gate par save karo. Existing tracker unavailable/writable na ho toh exact limitation report karo.
- Status — ✅ evidence se verified, ❌ confirmed defect still open, ⚠️ insufficient or deferred verification, — `NOT_APPLICABLE` with reason and source evidence. `Pehle` aur `Ab` separate. Original failure history preserve. Fix ke baad actual recheck se hi ✅. Rule-level statuses original canonical vocabulary ke saath map karo.
- Har unit ke baad **isi chat mein** har expected row including already-correct and not-applicable rows show karo. Gate-wise Markdown tables allowed. Har 01–34 ID ki row and per-condition sub-rows. No sampling, no file-only output, no “baaki sab sahi”. `Total rows = ✅ + ❌ + ⚠️ + —`, missing rows zero. Before final check: possible pending safe fixes = 0, possible pending authorized checks = 0, missing rows = 0. Outstanding inaccessible/out-of-scope evidence honestly open rakho. Report changed files, unique bugs/fixes, feature parity, actual commands/results, blockers and release limitations.

**X/Y submodules finished.**

Verification status: `BACKEND_LOCAL_COMPLETE` / `BACKEND_LOCAL_INCOMPLETE`

Release status: `INTEGRATED_RELEASE_NOT_VERIFIED` / actual evidence-backed status

**Unit N (`actual/path`) — Kaam poora hua / Kaam abhi adhoora hai**

| ID / original rule | Checkpoint | Jaancha? | Pehle | Kya fix kiya | Saboot (file:line ya test result) | Ab |
|---|---|---|---|---|---|---|
| Actual ID | Actual condition | Haan/Nahi | Actual status | Actual change or reason | Actual evidence | Actual status |

Placeholder ko actual evidence se replace karo. Current unit ki required in-scope evidence ya safe fix blocked ho toh incomplete dikhao, X mat badhao, blocker/actions/needed owner decision batao aur next-unit question mat poochho. Current unit ka backend-local scope complete and next pending ho toh tracker mein uska actual stable ID/path `haan ka intezaar` mark karo, full tables aur **X/Y submodules finished.** dikhao, phir last line mein exact question poochho aur ruk jao.

Kya main **Unit <agla ID> (`<agla exact path>`)** ke ye fixes lagakar verify karun?

Is question ka matlab next unit ke approval ke baad audit, us audit mein identified verified fixes aur recheck hai. Question bhejne ke samay `ye fixes` ko already-discovered defects ka claim mat banao. Next unit ke defects approval se pehle assume ya audit mat karo. Clear `haan`, `NEXT` ya specific unit-start instruction milne par hi woh unit shuru karo. Old broad scope, silence aur status request approval nahi. Current unit incomplete ho toh `NEXT` se use silently skip mat karo. X=Y ke baad read-only reconciliation complete karke final status do, agla question nahi.

## End checklist — AI per current unit

Ye Markdown boxes template hain. 01–34 boxes summary hain, detailed chat table mein har separate condition/operation ke sub-IDs mandatory hain. 14 release-gate boxes separate verification ke liye hain. `[x]` tabhi jab corresponding checklist table ki saari applicable subconditions actual evidence se verified hon. Missing test/contract/environment par unchecked aur reason. Not-applicable par `N/A` + source-backed reason, false tick nahi. Box ka clickable hona viewer par depend karta hai. Tick akela proof nahi, chat table aur tracker mandatory hain.

### Scope aur P0

- [ ] `P0-A` — Governing rules, precedence, scope and actual stack verified.
- [ ] `P0-B` — Current unit, tracker, X/Y and one-unit approval verified.
- [ ] `P0-C` — 1:1 ownership and contracts mapped with missing evidence identified.
- [ ] `P0-D` — DB targets are disposable and all forbidden execution boundaries preserved.

### Checkpoints 01–04

- [ ] `01` — Endpoint, flow, permissions and data ownership inventory.
- [ ] `02` — Preserve and complete existing features and tests.
- [ ] `03` — No fake success, data loss or hidden failures.
- [ ] `04` — Verified business rules and boundary cases.

### Checkpoints 05–08

- [ ] `05` — Canonical structure, root quarantine and folders.
- [ ] `06` — Five qualification gates, count, split and promotion.
- [ ] `07` — WET business isolation, DRY core and DI.
- [ ] `08` — Docs trio, 22 sections, harness, stubs and seven slots.

### Checkpoints 09–12

- [ ] `09` — Verified frozen API, DTO and complete UI contract.
- [ ] `10` — DTO validation, query limits and mass assignment.
- [ ] `11` — Controllers, response envelope and safe error handling.
- [ ] `12` — Pagination, filters, lookup and applicable RAG.

### Checkpoints 13–17

- [ ] `13` — JWT, refresh rotation, session and login protections.
- [ ] `14` — RBAC, resource ownership and non-HTTP authorization.
- [ ] `15` — Trusted tenant identity and fail-closed context.
- [ ] `16` — Master/tenant routing, predicates and isolation tests.
- [ ] `17` — Security, privacy, input, logging and retention.

### Checkpoints 18–21

- [ ] `18` — Table ownership, FK boundaries, constraints and entity parity.
- [ ] `19` — Disposable migrations, seeds, compatibility and recovery.
- [ ] `20` — Scoped criteria, 404/409 and transaction resource cleanup.
- [ ] `21` — Real schema and SQL parity, parameters and performance.

### Checkpoints 22–26

- [ ] `22` — UnitOfWork, outbox, events, races and compensation.
- [ ] `23` — Idempotency lifecycle, replay, concurrency and webhooks.
- [ ] `24` — Applicable domain state, resource and capacity invariants.
- [ ] `25` — Minor-unit money, ledger, atomic effects and reversals.
- [ ] `26` — Historical analytics, metric provenance and tenant timezone.

### Checkpoints 27–30

- [ ] `27` — Redis responsibilities, durable events, jobs and DLQ.
- [ ] `28` — Scoped cache, after-commit invalidation and safe locks.
- [ ] `29` — Adapters, timeouts, webhook verification and observability.
- [ ] `30` — Applicable upload, export, mobile, notifications and i18n.

### Checkpoints 31–34

- [ ] `31` — TypeScript, naming, file limits and dependency guard.
- [ ] `32` — Real behavioral tests, regression and 8-state harness.
- [ ] `33` — Authorized local checks, release gates and evidence scope.
- [ ] `34` — Final diff, preserved features, docs and honest status.

### Original backend 14 release gates — independent evidence

Har gate ke liye source, local runtime, out-of-scope integration aur release status separately record karo. `[x]` sirf jis assessment purpose ke saare required proof available hon us par. Ek green source gate se production readiness claim nahi.

- [ ] `BG-01` — Universal 4-tier hierarchy and domain root.
- [ ] `BG-02` — Business depth one and permitted artifact exceptions.
- [ ] `BG-03` — Sibling isolation and no business cross-imports.
- [ ] `BG-04` — WET business code and DRY platform contracts.
- [ ] `BG-05` — Dual-layer tenant isolation with scope-specific exceptions.
- [ ] `BG-06` — Canonical discriminated JSON response envelope.
- [ ] `BG-07` — HTTP status enums in source.
- [ ] `BG-08` — Standalone harness and seeder.
- [ ] `BG-09` — Eight standard mock scenarios.
- [ ] `BG-10` — Core stubs, host parity and seven-slot manifest.
- [ ] `BG-11` — Idempotency, concurrency, permission seeds and secrets.
- [ ] `BG-12` — Documentation trio, 22 sections and AI repair scope.
- [ ] `BG-13` — Local RAG projection with security and JSON compatibility.
- [ ] `BG-14` — CI portability and purpose-specific web/integrated readiness.

### Final evidence and next unit

- [ ] `FINAL-A` — Fresh full current-unit inventory and recheck performed.
- [ ] `FINAL-B` — All 01–34 and applicable original rules have detailed evidence rows, including N/A reasons.
- [ ] `FINAL-C` — Possible pending fixes/checks and missing rows are zero, with unavailable evidence explicitly open.
- [ ] `FINAL-D` — X/Y and backend-local vs external E2E/Selenium/production readiness reconciled honestly.
- [ ] `FINAL-E` — Next actual unit awaits approval, or final scope reconciliation is complete.

[END — BACKEND EVERY-MESSAGE RULES]
