---
name: backend-submodule-audit
description: >-
  Mandatory P0 execution protocol for auditing, fixing, and re-verifying ONE backend
  submodule at a time (NestJS, TypeScript, TypeORM, PostgreSQL, Redis, BullMQ) across
  all roles using P0 1:1 ownership, Gates 1-8, checkpoints 01-34, BACKEND_RULE_CHECKLIST.md,
  Roman Hinglish checklist reporting, and explicit stop-before-next-submodule user approval.
  Use this skill for EVERY backend submodule audit, repair, check, or re-verification task.
---

BACKEND — AUDIT, FIXES AUR DOBARA JAANCH
Scope = [role / domain / submodule / path]
Stack = NestJS, TypeScript, TypeORM, PostgreSQL, Redis, BullMQ
Sabhi roles. Diya hua scope lo, last modified folder se guess mat karo. Updates, checklist aur final simple Roman Hinglish mein do. Paths, commands aur IDs asli rakho.

EK BAAR MEIN SIRF EK SUBMODULE [P0]
• Tree, routes aur tracker se scope ki list, stable IDs aur paths lo. Role/domain/list se ginti aur order tay karo. Ek approval = ek submodule. Current flow ki dependencies aur shared checks jaancho. Doosre unit ka audit, planning, fix ya test background mein bhi mat shuru karo.
• Pehli baar user ka chuna unit lo, warna scope ka pehla pending unit. Resume par current ka adhoora kaam poora karo. Pichhla unit poora hai toh pehle neeche ka approval rule lagao. Purani haan se agla unit kabhi auto-start mat karo.
• Pehle structure aur P0, phir P1, P2. Current unit ka har chhoota, partial, ❌ ya ⚠️ checkpoint khud jaancho. Har safe in-scope galti, chhoti ya purani bhi, bina dobara permission fix karo → failed case aur regression checks phir chalao → tracker update karo. Jab tak mumkin hai, repeat karo. “Baaki fix karun?” mat poochho.
• Rukavat par logs aur safe alternatives jaancho. Baaki current kaam poora karo. Sirf zaroori access, product decision, scope badlaav ya irreversible action par sawaal karo.
• Har gate par original rules phir padho. User edits, archives, security, privacy aur contracts bachao. Unauthorized files/packages mat badlo. Missing reference, conflict ya pending split likho. Permissions, formulas, contracts ya results invent mat karo.

Governing document — BACKEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md

Sirf authorized backend source, migration, tests, docs aur wiring badlo. Frontend requirements aur contracts sirf padho. Frontend changes/testing, RBG planning, external Python API E2E, Selenium, production DB operations aur unauthorized dependencies mana hain.

P0 — STRICT 1:1 SUBMODULE OWNERSHIP

Rules 0A.1, 0A.2, 38 aur 90 Gate 6. Har operation ka exact method aur path → owning controller → authentication, guards, DTO → local service/orchestrator → local repository → scoped PostgreSQL query → mapper aur response trace karo. Prefix match akela kaafi nahi hai.

Sibling @Module, service, repository, business DTO, internal helper, HTTP call ya proxy se coupling mat banao. libraries_overview ko users/directory par dependent mat karo. Composite workflow aur lookup usi ke approved owner endpoint se poora karo. Sirf authorized same-DB read joins, published workflow contracts aur transactional outbox events use karo. Sibling table mein seedhi write aur duplicate DDL ownership mana hain.

GATE 1 — HAR FEATURE BACHAO [P0]

01. Pehle endpoints, methods, request/response fields, permissions, calculations, business flows, jobs, events, owners aur incomplete features ki inventory banao. Registered routes aur actual code milao.

02. Koi feature, endpoint, method, entity, consumer-required field ya genuine test hatao, chhupao, comment-out ya disable mat karo. Adhoora implementation poora karo. Validation, authorization, constraints ya business rules weak mat karo.

03. Fake business data, success, empty handlers, silently swallowed errors aur RAM-only business persistence hatao. DB failure ko 0, empty array ya success mein mat badlo. Asli empty, zero aur false bachao.

04. Verified calculations, eligibility, state transitions, expiry, cancellation, renewal, availability, null, blank, negative, invalid aur boundary values jaancho.

GATE 2 — ARCHITECTURE AUR ISOLATION [P0]

05. src/backend-{role}/{role}-modules/{role}-{domain}/{submodule}/ aur kebab-case follow karo. Rules 0H, 0I aur 0G-D. {role}-core/ mein sirf framework infra. Domain root mein [role]-[domain].module.ts aggregator, master docs, [role]-[domain]-dependencies.md aur autonomous submodules. Feature root mein {submodule}.module.ts, AI_REPAIR_SCOPE.md, docs aur prescribed folders. Loose business files mana hain.
Business folders {submodule}-{artifact}/ hon. Rule 0H ka capability prefix lagao. Example members-directory/ ke andar directory-services/admin-members-directory-query.service.ts. Required prefixed folders — controllers, services, repositories, dto, types, constants, exceptions, domain, mappers, tests (unit, fixtures, harness). Entities, locales, jobs, adapters, migrations aur seeds jahaan laagu hon. contracts/ unprefixed exception hai. Missing required structure banao. Required .gitkeep bachao.

06. Rule 0I ke paanch gates alag jaancho — frontend route/tab, entity ya transactional lifecycle, source file count, standalone tests aur DI/sibling isolation. Target 5–20 TypeScript/Python source files. Docs, .gitkeep aur JSON manifests mat gino. >25 source files aur 3+ independent entity lifecycles hon toh same domain mein sibling submodules ka split mandatory hai. 3+ complex independent workflows, entities aur API contracts wali capability par Domain Promotion Law alag lagao. Sirf file count par mat todo. <3 files ke nano-modules mana hain. Count, lifecycles, decision aur 1:1 mapping record karo. Authorized split khud karo aur contracts recheck karo. Nested business submodules, flat dumping, unrelated mergers aur ek CRUD action, utility ya endpoint ke nano-modules mana hain.

07. Business DTOs, logic, repositories, mappers, helpers, constants aur fixtures local rakho. Auth, logging, tenant resolution, DB routing aur response infra centralized rahe. Host → role → domain → feature registration aur DI jaancho. Feature mein approved forFeature() use karo. forRoot(), forRootAsync(), naya global pool, Redis ya config bootstrap mat banao. Barrels, cycles aur sibling business injection mana hain.

08. AI_REPAIR_SCOPE.md, contracts/core-contracts.stub.ts aur contracts/required-core-contracts.json actual host se milao. Adhiktam 7 approved core dependency slots. Standalone compilation jaancho. Test stubs ko production mein mat lao. {submodule}-backend-feature.md mein YAML aur 22 sections, saath mein {submodule}-backend-forbidden.md aur {submodule}-backend-contract.md. Rule 49 ke mutabik events, contracts aur dependencies record karo.

GATE 3 — API, VALIDATION AUR ERRORS [P0/P1]

09. Rules 67 aur 82A ke mutabik frontend ki UI Data Requirements, agreed API contract, route, verb, fields, types, nullability, nested DTOs, filters, lookups, KPIs, detail views aur Swagger/OpenAPI milao. Implementation se pehle owning UI aur API contract ka verified freeze milao. Missing fields frontend se guess mat karvao. Public contract ek taraf se mat badlo.

10. class-validator aur class-transformer se path, query, body, nested arrays, optional/null fields, UUID, enums, dates, size, length, numeric bounds aur pagination validate karo. ValidationPipe mein transform, whitelist aur forbidNonWhitelisted enforce karo. Mass assignment aur unauthorized fields roko.

11. Thin versioned command/query controllers, HttpStatus, typed exceptions, global interceptor aur filters rakho. JSON mein ek ApiResponse<T> envelope ho. success, message, requestId aur typed data, failure par data=null, statusCode, errorCode, error aur applicable validationErrors do. Validation, auth, forbidden, missing, conflict, timeout aur internal errors alag rakho. Response, logs, jobs aur events mein raw entity, exception.message, SQL, secrets ya stack leak mat karo. Internal errors ko approved safe public message se map karo. Field errors aur requestId bachao.

12. Server-side filters, search, stable sorting, pagination, total, PaginationMeta aur lookups jaancho. Applicable GET ?format=rag ko local mapper se do. Usmein bhi RBAC, tenant isolation aur masking rakho.

GATE 4 — SECURITY AUR MULTI-TENANCY [P0]

13. JWT signature, algorithm, expiry, issuer, audience, token purpose aur claims verify karo. Secure refresh storage, rotation, reuse detection, revocation, password hashing, recovery, privileged access aur login rate limits jaancho.

14. HTTP, jobs, consumers, schedulers, WebSockets aur exports par applicable RBAC, resource ownership aur field permissions server par enforce karo. Local tests mein doosre user ka ID aur unauthorized fields dene par denial verify karo.

15. Verified identity, TenantContext, migrations aur entities se actual tenant key milao. Library OS ka libraryId aur reference ka gymId andaaze se interchange mat karo. Client header, body ya query ko authority mat maano. Missing, null, undefined ya invalid tenant context par access roko.

16. MASTER_DB aur TENANT_DB alag rakho. Har tenant operation mein correct database-per-tenant routing aur tenant predicate, branch-scoped data mein branchId bhi. Insert mein trusted ownership set karo. Reads, updates, deletes, joins, aggregates, raw SQL, search, bulk, pools, jobs, caches, events, exports aur idempotency records mein isolation jaancho. Global master data ka authorized scope alag rakho.

17. Injection, SSRF, resource exhaustion, Helmet, CORS, CSRF, rate limits, secrets, encryption, PII masking, secure serialization, redacted audit logs, retention aur applicable erasure jaancho.

GATE 5 — TYPEORM, MIGRATIONS AUR RAW SQL [P0]

18. Rules 39A/39B. DDL se pehle sab roles mein table ka ek registered entity/migration owner, DB placement, read-only joins, events aur references map karo. Queryable fields typed columns hon. Same-DB relationships mein named FK, cross-DB mein indexed logical UUID aur service/event validation rakho. Entities, domain models, repositories, mappers aur DTOs alag rakho. Schema, column names/types, defaults, nullability, enums, base fields, PK/FK, UNIQUE, CHECK, indexes, relationships, cascades, soft delete aur immutable exceptions milao. Cross-DB physical FK mana hai. Immutable events aur ledger par soft-delete mat lagao.

19. Pehle connection target confirm karo. Alag disposable local MASTER_DB aur zaroori TENANT_DB mein har DB ki poori registered migration chain dependency order mein chalao. Files, registration, history aur pending migrations milao. Required transactional idempotent seeds chalao. Existing user DB reset mat karo. synchronize:false rakho. Applied migration rewrite mat karo. Owned forward migration, safe backfill, compatibility aur recovery jaancho. Badlaav ke baad phir apply aur verify karo. Missing registration aur migration order bhi jaancho. Permission sync repeat-safe ho.

20. Null, undefined ya empty criteria se unscoped reads aur updates/deletes roko. Affected rows, 404 vs 409, transactional EntityManager, rollback, QueryRunner release, DataSource ownership aur connection cleanup verify karo.

21. information_schema aur pg_catalog ko migrations, entities aur actual raw SQL se milao. Quoted identifiers, aliases, JOIN, CTE, WHERE, aggregate, ORDER BY, casts, placeholders, writes, ON CONFLICT aur RETURNING jaancho. Real local PostgreSQL par default aur alternate paths chalao. Parameters, allowlisted dynamic fields, correct counts, duplicates, N+1, timeouts, indexes aur pool budget jaancho. SQL sirf local repository mein. Rule 7 ke hisaab se 5+ query methods par concern-wise split karo, har method ki alag repository mat banao.

GATE 6 — CONCURRENCY, BUSINESS AUR FINANCE [P0]

22. Multi-step writes mein approved Orchestrator/UnitOfWork use karo. Mutation aur required outbox event ek transaction mein commit karo. Partial writes, stale state, races, locks, lock ordering, deadlocks, bounded retries aur compensation jaancho. External network/payment calls DB transaction se bahar rakho.

23. Rule 103 ke applicable duplicate-sensitive, offline, financial, communication, bulk, async aur external side-effect operations par UUIDv4 Idempotency-Key enforce karo. PostgreSQL mein actor + tenant + endpoint + key scope, durable uniqueness, payload fingerprint aur original response replay verify karo. Badle payload par same key ko 409 do. Concurrent retries, Redis locks, crash recovery aur provider idempotency jaancho. Durable DB guarantees bachao. Har mutation ko naturally idempotent, key-protected ya non-retriable classify karo. GET par key mat maango. Inbound webhook ki signature pehle verify karo, phir provider event/delivery ID se duplicate roko.

24. Jahaan laagu ho, seat overlap, active locker uniqueness, shift capacity/timing, eligibility, attendance duplicates, membership expiry/renewal/suspension, booking cancellation aur resource release alag jaancho.

25. Integer minor units, ISO-4217, BIGINT precision aur applicable immutable double-entry ledger rakho. Journal aur currency ke debit-credit, payment, duplicate refunds, reversals, wallet aur authoritative balances reconcile karo. Monetary floats mana hain.

26. Historical events bachao. Reports aur dashboard metrics ko actual rows se milao. UTC timestamps, date-only values, tenant timezone, billing cutoffs aur reporting boundaries alag jaancho.

GATE 7 — DISTRIBUTED SYSTEMS AUR RELIABILITY [P0/P1]

27. Redis caching, BullMQ jobs, durable Redis Streams aur ephemeral Pub/Sub ki roles alag rakho. Transactional outbox relay, event registration, consumer validation, tenant context, idempotency, retries, backoff, DLQ, crash recovery aur distributed scheduling jaancho.

28. Cache keys mein applicable tenant, branch, user aur resource scope rakho. Invalidation commit ke baad. TTL, stale reads, Redis failure, lock owner, expiry aur safe release jaancho. Kisi doosre process ka lock mat chhodo.

29. Approved adapters, timeouts, bounded retries, circuit breakers, webhook signature aur replay protection jaancho. Central env validation, structured logs, request correlation, tracing, health checks aur graceful shutdown rakho.

30. Applicable uploads, private storage, resumable transfers, async tenant exports, durable notifications, socket recovery, mobile compatibility, push aur offline conflicts verify karo. User-facing API messages, jobs aur templates mein EN/HI keys se actual response tak language, fallback aur interpolation jaancho. Stable codes mat translate karo.

GATE 8 — CODE QUALITY AUR DOBARA JAANCH

31. Strict TypeScript, explicit returns, meaningful names, absolute imports, responsibility comments, approved stack aur current docs/manifest rakho. Unsafe any, @ts-ignore, @ts-nocheck aur fake type bypass mana hain. Rule 0H ke [role]-[submodule]-[description].[type].ts aur configured ESM aliases rakho. Rule 75 line limits — controller 200, service 300, repository 200, entity/DTO 150, module 100, utility/mapper 120. Documented exception process aur Rule 77 follow karo.

32. Local regression tests se failure aur fix dono ka saboot lo. Authorization, tenant separation, validation, rollback, concurrent requests aur retries cover karo. Standalone harness ke ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500 aur TIMEOUT scenarios jaancho. Fake assertions ya skipped tests mana hain.

33. Actual repo scripts se backend-local typecheck, lint, build, unit, integration, PostgreSQL, schema aur contract checks chalao. Required local services aur workers chalao. Har valid case ke saath denied aur invalid cases bhi chalao. Production side effects mat trigger karo. Rule 90 ke SAST, SCA, secret scan, typecheck, SQL/entity/migration parity, route+verb parity, UTF-8 no-BOM aur host stub checks jaancho. 14 backend gates aur Rule 113 ka evidence rakho. Source pass se production release claim mat karo. Missing host ko exact owner aur impact ke saath record karo.

34. Badli files phir kholo. Complete execution paths, access controls, DB integrity, old vs new features aur final diff milao. Apne unrelated edits, lost features aur regressions theek karke phir jaancho. User ke edits mat hatao.

BACKEND_RULE_CHECKLIST.md ki working copy use karo. Agar template nahi hai toh neeche ke format mein banao. Source, local runtime aur unavailable evidence ka farq saaf rakho.

CURRENT UNIT KI FRESH JAANCH [P0]
• Final se pehle current source se is unit ki inventory dobara banao. Unchanged files, nested flows aur alternate branches bhi gino. Purane ticks ko proof mat maano.
• Har feature aur rule ko pehli list, final diff aur tracker se milao. Chhoote, duplicate, moved aur untested items dhoondo. Sampling mana hai. Registered endpoints ko controllers se aur repository queries ko migrated PostgreSQL se dobara milao. Jobs, events, exports, error responses, tenant/branch denial aur retry ke actual effects bhi jaancho. Fixtures se live persistence pass mat do.
• Har scan hit ka source dekho. Bug, false positive ya pushti baaki ka saboot do. Har confirmed bug ka pattern poori current unit mein khojo. Last fix ke baad fresh jaanch repeat karo. Chalte checks ka result lo. Mumkin checks defer mat karo.
• Jab scope ke sabhi units alag-alag approval se verify ho chuke hon, tabhi poore scope ki read-only jaanch karo. Inventory, code, tracker aur saboot milao. Pehle ke kisi unit ka proof galat ya purana nikle toh use phir kholo, ginti sudhaaro aur uske kaam se pehle alag haan lo.

HAR UNIT KI CHECKLIST CHAT MEIN DIKHAO [P0]
• Shuru mein 01–34 (34 alag IDs) ki list banao. Bina number ke P0, 1:1 ownership aur har applicable original rule ko bhi map karo. Har alag shart aur operation ki apni row ho, zaroorat par 01a, 01b jaise sub-ID do. Har gate par save karo. Ek bug ko ek ID do.
• Pehle aur Ab alag dikhao. ✅ saboot se sahi, ❌ galti baaki, ⚠️ jaanch adhoori, — laagu nahi (wajah zaroor). Fix ke baad pehle ka ❌ bachao, Ab mein recheck ke baad hi ✅ lagao. Partial ✅, file presence ya sirf green build se pass mana hai.
• Expected IDs aur table ki rows milao. Chhooti shart ki jaanch karo. Fixable ❌/⚠️ par kaam jaari rakho. Final se pehle mumkin pending fixes = 0, mumkin pending jaanch = 0, chhooti rows = 0. Koi zaroori saboot missing ho toh unit khula hai.
• Y = chune scope ke unique submodules. X = poori tarah verify hue unique units. X + khule = Y. Current ko ek baar gino. Agli haan ya prompt dobara milne par wahi tracker aur Y rakho. Sirf ek unit ka naya scope ho toh Y = 1. Split ya re-open se ginti badle toh wajah do. Bina saboot ginti/ID guess mat karo, ? aur wajah do.

HAR UNIT KE BAAD ISI CHAT MEIN YE FORMAT DO
**X/Y submodules finished.**
**Unit N (`asli/path`) — Kaam poora hua / Kaam abhi adhoora hai**

| ID / original rule | Checkpoint | Jaancha? | Pehle | Kya fix kiya | Saboot (file:line ya test ka nateeja) | Ab |
|---|---|---|---|---|---|---|
| [ID] | [ek asli shart] | [Haan/Nahi] | [sthiti] | [badlaav ya wajah] | [asli saboot] | [sthiti] |

• Placeholders ko asli values se badlo. Saari rows seedhi Markdown table mein dikhao, pehle se sahi aur laagu na hone waali bhi. Lambi ho toh gate-wise tables do. Code block, file/link, sirf totals, “baaki sab sahi” ya chhooti rows manzoor nahi.
• Kul rows = ✅ + ❌ + ⚠️ + —. Chhooti rows, unique bugs, fixes, badli files, feature milaan, checks aur bache risks batao. Bina saboot 100% ya production-ready mat bolo.

AGLE SUBMODULE SE PEHLE RUKO [P0]
• Asli rukavat se ek bhi required fix, check ya row baaki hai toh “Kaam abhi adhoora hai” dikhao. X mat badhao. Wajah, koshish aur zaroori madad batao. Agle unit ka sawaal mat poochho.
• X = Y par final table aur X/Y dekar khatam karo. Agla sawaal nahi.
• Current poora ho aur agla pending ho toh tracker mein uska asli ID/path aur “haan ka intezaar” save karo. ID ko X+1 mat maano. Poori table dikhane ke baad **X/Y submodules finished.** phir likho. Aakhri line mein placeholders badalkar sirf yeh poochho aur turant RUKO —

Kya main **Unit <agla ID> (`<agla exact path>`)** ke ye fixes lagakar verify karun?

• Is sawaal ke baad user ki saaf “haan”, “NEXT” ya usi unit ko shuru karne ke naye nirdesh ka intezaar karo. Tabhi sirf woh ek unit shuru karo. Status, khamoshi ya wahi broad scope dobara milna haan nahi hai. Prompt phir mile toh rules phir padho. Har unit ke baad yahi rukna hai.
[END — BACKEND]
