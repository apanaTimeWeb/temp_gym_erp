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
---

# COMPLETE NORMATIVE RULEBOOK — `BACKEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md` (v1.2.2, `2026-12-12`)

> **Source Lock (ONLY V1):** Is section mein **SIRF** `BACKEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md` (`v1.2.2`, `2026-12-12`) ke rules deeply embedded hain (`0A`–`0I`, `0G-A`–`0G-D`, `1`–`124`, `24A`–`24C`, `39A`–`39B`, `82A`, `112A`–`112D`, Structure Gate, WET/DRY Matrix, Stack Baseline, Compliance Vocabulary, 14-Gate Release Matrix, 22-Section Templates, Minimum Evidence Standard). Koi V6.4 execution-prompt rule (Mode A/B Boot Declaration, Stage 1–3 orchestration, RBG planning workflow, `progress.json` schema, 118-item fixed checklist) add nahi kiya gaya hai.
>
> **Single-Submodule Scope Lock (Upar ka Protocol Active Rahega):** Ek backend submodule audit/fix/re-verify task mein upar ka protocol (`EK BAAR MEIN SIRF EK SUBMODULE`, frontend read-only, no RBG planning, no external Python API E2E edits, no Selenium edits, no prod DB ops, explicit stop-before-next-submodule) hi execution scope tay karta hai. V1 ke host-level, external-suite ya packaging rules (`Rule 16` root `postman_collection.json`, `Rule 27`/`43` pytest E2E, `Rule 51` `INTEGRATION_GUIDE.md`, `Rule 112`/`112A–112D` Selenium, `Rule 113` delivery truth, Diamond Protocols) poori accuracy ke liye neeche included hain — single-submodule run mein unhein sirf contract/read-only audit ya canonical classification (`OUTSIDE_SUPPLIED_SCOPE`, `DEFERRED_TO_HOST_RUNTIME`, `NOT_APPLICABLE`) ke liye use karo jab tak user alag explicit scope na de.

---

## A. Enforcement Header, Failure Handling, Evidence Taxonomy & Precedence

- **Strict Modal Words:** `MUST` / `REQUIRED` = absolute mandate (zero omission/exception); `MUST NOT` / `FORBIDDEN` = absolute prohibition; `encouraged` / `preferred` = default requirement (deviation needs documented justification); `Optional` sub-folders = optional only when module genuinely has no such artifact; `except` / `unless` = valid only when ALL stated conditions are met and documented.
- **Architectural Completeness Mandate:** Incomplete DTO validation, missing `class-validator`, missing `gymId`/tenant predicates, raw unhandled errors (`throw new Error`), missing idempotency, missing migrations, or missing tests MUST be actively repaired and completed in Repair Mode.
- **Anti-Destruction (Zero Feature Eviction):** NEVER delete, remove, comment out, or strip half-built endpoints, service methods, entities, or business flows to pass an audit. Complete the missing half additively (DTOs, service logic, repository queries, tests, rule fixes).
- **Failure Handling Protocol:**
  - *Audit Mode:* Record `NON_COMPLIANT` with rule ID, exact evidence, affected file/path, impact, and remediation. Continue auditing unrelated rules. Never mark affected item compliant.
  - *Repair Mode:* Fix violations inside writable scope — structural violations FIRST, then business logic. If a fix requires out-of-scope files, record `BLOCKED_BY_SUPPLIED_SCOPE` with exact owner action.
  - *Hard Stop Conditions (ONLY these 4):* (1) ambiguous security-sensitive action risking data exposure, tenant leak, financial loss, or irreversible deletion; (2) unresolved `SOURCE_CONFLICT` / `CONTRACT_CONFLICT` needing owner decision; (3) unapproved dependency install; (4) production secrets, credentials, or live infra access required. Unaffected verified work remains valid.
- **Deterministic Confidence Taxonomy:**
  - `VERIFIED`: Proven by source file path, exact line reference, verified API contract, schema, mock fixture, repo config, or normative architecture rule.
  - `DERIVED`: Deterministically derived from verified types/interfaces or architecture-mandated patterns.
  - `CONTRACT_MISSING`: Strictly external/third-party unknown specs (unprovided webhook secret, gateway key, unknown commission %). **NEVER** an excuse to leave DTOs, validation, error handling, services, or repos incomplete.
  - `ASSUMED`: **STRICTLY FORBIDDEN** (architecture failure). Invalid evidence: guessing, naming assumptions, generic habits, prior project patterns.
- **Conflict Classification Codes:** `SOURCE_CONFLICT` (conflicting supplied rules), `CONTRACT_CONFLICT` (contract conflicts with rule), `BLOCKED_BY_SUPPLIED_SCOPE` (evidence outside scope), `NOT_VERIFIED` (insufficient evidence), `BLOCKED_BY_SUPPLIED_CONTRACT` (verified contract makes safe execution impossible), `STACK_CONFLICT` (unapproved tech), `CONFIG_DRIFT` (env-key drift). Never invent resolutions.
- **Master Cross-Document Precedence Order (Highest → Lowest):**
  1. Security, privacy, authorization, tenant isolation, legal/compliance, data integrity
  2. Database constraints, migration backward compatibility, transactional integrity
  3. Explicit user-approved scope & verified API/domain contracts
  4. `BACKEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md`
  5. Role audit/repair workflow sequencing (`V6_4` when applicable)
  6. Frontend API client/network behavior & verified contract fixtures
  7. Feature/sub-module docs (`*-backend-contract.md`, `*-backend-feature.md`, `*-backend-forbidden.md`)
  8. Existing repository implementation conventions
- **Core Philosophy & Minimum-Context Principle:** Extreme Isolation for AI-assisted development. Default repair boundary = owning autonomous sub-module (prefer single file; multi-file allowed within owning dependency graph for Orchestrator/TX/contracts/tests; never bloat across unrelated files).
- **Pre-Code/Pre-Audit Confirmation:** Read complete V1 rules (incl. `120–124`); identify active framework (`NestJS` or `Django`, else `FRAMEWORK_NOT_VERIFIED`); confirm Project Stack Baseline; pass Critical Structure Gate; consult Canonical Rule Index; load Minimum Evidence Standard.
- **Executive Canonical Diamond Protocols (V1 Header):** (1) Anti-Deception ZIP naming (`backend-{role}-v{N}-PARTIAL-rbg{X}.zip` vs `ALL-RBGS-COMPLETE.zip` at 100% only); (2) Pre-Delivery 3-Table Cross-Check Gate (RBG Closure, Submodule Physical Ledger, Canonical Rules Sweep — no post-delivery excuses); (3) 1-Click actionable artifacts (`RequestFeedback: true`) / modals; (4) Clarification modals w/ Option 1 `(Recommended)` (zero open-ended essays); (5) Concise telemetry (`✓ [Done]: ... ⚙️ [In Progress]: ...`, English statuses/evidence/code/paths, Roman Hinglish conversational ok, NO Devanagari); (6) Balanced workload density (min 8 findings / 4 files, max 25 findings / 18 files). *(Note: Single-submodule runs obey the top-of-skill stop & no-RBG lock.)*

---

## B. Critical Structure Gate, WET vs DRY Matrix & Project Stack Baseline

### Critical Structure Gate (Verify BEFORE Deeper Rules)
1. `backend-{role}/` exists (or normalized first in repair).
2. `{role}-core/` exists inside `backend-{role}/` (or host-provided on isolated feature slice).
3. `{role}-modules/` exists inside `backend-{role}/`.
4. 100% of business feature domain modules live ONLY inside `{role}-modules/`.
5. **Domain Module Quarantine:** Domain root contains ONLY `[role]-[domain].module.ts` aggregator, master docs (`-backend-feature.md`, `-backend-forbidden.md`, `-backend-contract.md`, `-dependencies.md`, optional `-collection.json`), and child `{sub-module}/` folders. Zero business implementation code in domain root.
6. **Sub-Module Autonomy:** 100% of controllers, services, repos, DTOs, entities, tests live inside `{sub-module}/`.
7. **Folder Pattern:** Every business artifact sub-folder uses `{submodule}-{artifact}/` (capability stem, e.g., `dashboard-controllers/`). Exceptions: `contracts/`, `{submodule}-tests/{unit,fixtures,harness,integration}/`, `{submodule}-locales/{lang}/`.
8. **Doc Trio:** Every sub-module has `{submodule}-backend-feature.md` (YAML + all 22 canonical sections), `{submodule}-backend-forbidden.md`, `{submodule}-backend-contract.md`.
9. **Universal Envelope:** Discriminated union `ApiResponse<T> = ApiSuccess<T> | ApiFailure` (`requestId`, `success`, `data`, `error`, `errorCode`, `statusCode`).
10. **Ambient Stubs & Manifest:** `contracts/core-contracts.stub.ts` + `contracts/required-core-contracts.json` (external dependency budget ≤ 7).
11. **8-State Mock Catalog:** `ACTIVE`, `EMPTY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVER_500`, `TIMEOUT`.
12. **Dual-Layer Multi-Tenancy:** DB-per-tenant connection routing + mandatory `gymId`/`branchId` predicate in every tenant repo query.
13. **Production Safety Guards:** `Idempotency-Key` (or `X-Idempotency-Key`) UUIDv4 on mutations, distributed locks, rate limits, zero raw secrets.
14. **Isolated Module Input Scope:** Missing host monolith infra/sibling modules outside an isolated slice MUST NOT halt execution (`OUTSIDE_SUPPLIED_SCOPE`).

### Canonical WET vs DRY Governance Matrix
| Layer | Paradigm | Scope | Must Do | Strictly Forbidden |
|---|---|---|---|---|
| Business Feature DTOs | **STRICT WET** | Sub-module local | Independent input/output DTOs + `class-validator` in `{submodule}-dto/` | Importing/sharing DTOs with siblings or parent domain |
| Business Services & Repos | **STRICT WET** | Sub-module local | Private queries, domain rules, mappers | Injecting sibling services or querying sibling repos directly |
| Feature Tests & Mock Scenarios | **STRICT WET** | Sub-module local | Local seeder, harness, 8-state `fixtures/` in `{submodule}-tests/` | Depending on sibling fixtures or shared business mock helpers |
| API Envelope & Serialization | **STRICT DRY** | `src/core/` | Universal `ApiResponse<T>` w/ `requestId` | Custom per-module JSON wrapper envelopes |
| Tenant Context & DB Routing | **STRICT DRY** | `src/core/` | Central JWT guard, `AsyncLocalStorage` `TenantContext`, DataSource pool router | Custom tenant resolution or bypassing `TenantContext` |
| DB Pool Budget & Driver Config | **STRICT DRY** | `src/core/` | Central pool limits, timeouts, `statement_timeout` (Rule 63) | Raw DB connections or overriding pool limits |
| Structured Logging & Tracing | **STRICT DRY** | `src/core/` | Global `nestjs-pino` w/ correlation, span, tenant scope | Ad-hoc loggers or `console.log` |
| Event Bus & Outbox Infra | **STRICT DRY** | `src/core/` | Shared transactional outbox publisher + Redis Streams | Direct sibling HTTP calls instead of events |

### Project Stack Baseline (Fixed Infrastructure Policy)
- **NestJS / TypeScript (Active):** NestJS, TypeScript (`strict: true`, `@/` → `src/`), TypeORM, PostgreSQL, Redis, **BullMQ** (background jobs), **Redis Streams** (durable domain events), **Redis Pub/Sub** (transient horizontal real-time fan-out), JWT, TypeORM migrations (`synchronize: false`), OpenAPI/Swagger, Jest (unit/harness), Python `pytest`+`httpx` (API E2E), Python Selenium (UI E2E).
- **Django / Python (Only if verified Django host):** Django, Python, Django ORM, PostgreSQL, Redis, **Celery** (background tasks), Redis Streams, Redis Pub/Sub, JWT, Django migrations, `drf-spectacular`.
- **Forbidden Alternatives (`STACK_CONFLICT`):** Prisma, MySQL, Memcached, RabbitMQ, Kafka, second ORM, second primary cache/broker. Redis Pub/Sub MUST NOT replace Redis Streams for durable events.
- **Mode A Missing Stack Gate:** ORM+DB, broker/queue, Redis role, auth mechanism, path alias, and migration tool must all be explicit; otherwise emit `MISSING_STACK_DEFINITION` (never guess).

---

## C. Canonical Compliance Status Vocabulary & Framework Gate

- **Only Allowed Audit Statuses (21):** `COMPLIANT`, `NON_COMPLIANT`, `PARTIALLY_COMPLIANT`, `NOT_APPLICABLE`, `SUPPLIED_AND_VERIFIED`, `SUPPLIED_BUT_MISMATCHED`, `SUPPLIED_BUT_INCOMPLETE`, `OUTSIDE_SUPPLIED_SCOPE`, `BLOCKED_BY_SUPPLIED_SCOPE`, `DEFERRED_TO_HOST_RUNTIME`, `EXTERNAL_DEPENDENCY_REQUIRED`, `FRONTEND_CHANGE_REQUIRED`, `NOT_VERIFIED`, `STACK_CONFLICT`, `FRAMEWORK_NOT_VERIFIED`, `DATA_COMPATIBILITY_NOT_VERIFIED`, `SOURCE_CONFLICT`, `CONTRACT_CONFLICT`, `CONTRACT_MISSING`, `BLOCKED_BY_SUPPLIED_CONTRACT`, `MISSING_STACK_DEFINITION`.
- **Every status requires:** Evidence (read/executed), Affected artifact(s), Remediation path (or reason none).
- **Runtime Unviability Rule:** Absent live DB/Redis/broker/server MUST NOT be labeled `BLOCKED_BY_ENVIRONMENT` or fail static architecture compliance — evaluate source statically and record live execution as `DEFERRED_TO_HOST_RUNTIME`.
- **Framework Applicability Gate:** Verify NestJS vs Django from repo evidence (never mix both; zero Spring Boot/Java). Unknown → `FRAMEWORK_NOT_VERIFIED`.

---

## D. Non-Numbered Architecture Gates (`0A`–`0I`, `0G-A`–`0G-D`)

- **0A — 4-Tier Hierarchical Module Boundary:** `APPLICATION → backend-{role}/ → {role}-modules/{role}-{domain}/ → {submodule}/`. AI Repair Unit = autonomous `{submodule}/` (or domain slice), NOT role container.
- **0A.1 — 1:1 Frontend Feature Isomorphism & Endpoint Ownership:** Applies to ALL roles (`admin`, `manager`, `superadmin`, `trainer`, future roles).
  1. Every FE feature domain maps 1:1 to `src/backend-{role}/{role}-modules/{role}-{domain}/`. Never merge domains into mega-modules or scatter across role controllers.
  2. **Strict 1:1 HTTP Endpoint Ownership:** 100% of controllers/services/repos/entities/DTOs/events/migrations/tests/OpenAPI stay inside the owning domain/sub-module. FE sub-modules MUST NOT call sibling backend sub-module routes for owned composite flows (e.g., `libraries_overview` provisioning a Main Admin account MUST hit a dedicated endpoint like `POST /api/v1/superadmin/libraries/directory/:id/admin-account` on its paired backend controller with local DTO/orchestrator/UnitOfWork/outbox + complete companion fields like `tempPassword`).
  3. **Role-Plane Purity:** Platform/control-plane (`backend-superadmin` / `MASTER_DB`: tenant registries, SaaS plans, global users) MUST stay separate from tenant-operational resources (`admin`/`manager` / `TENANT_DB`: branch seats, shifts, lockers, member plans).
  4. Autonomous hand-off without needing sibling or host root slices (`app.module.ts`, `main.ts`).
- **0A.2 — Universal Day-1 Sub-Module Architecture (15 Invariants):**
  1. Exact 4-tier tree mirroring FE sub-modules 1:1.
  2. **Domain Quarantine:** Domain root holds ONLY `[role]-[domain].module.ts`, master docs, `-dependencies.md`, optional `-collection.json`, and `{submodule}/` dirs.
  3. **Parent Shared Folder Ban:** `{domain}/common/`, `shared/`, `services/`, `utils/` are strictly forbidden.
  4. **Sibling Isolation & DI Firewall:** Zero `import '../sibling'`, zero importing sibling `@Module` or injecting sibling `@Injectable()`, zero pushing coupling onto FE HTTP.
  5. **Framework Boundary Invariants:** Same-DB ORM read joins/FKs allowed; cross-domain/sibling mutation side-effects via Domain Events (Outbox → Redis Streams); atomic multi-table same-DB writes via Orchestrator (`UnitOfWork`); single relational table owner (`39A`/`39B`).
  6. **Strict WET** across sibling DTOs, mappers, helpers, fixtures, tests.
  7. **ZIP Guarantee + Stubs + Budget:** `contracts/core-contracts.stub.ts` + `contracts/required-core-contracts.json` (`submodule`, `role`, `domain`, `externalDependencyBudget: 7`, `consumedHostContracts`, `emittedEvents`, `consumedEvents`, `mockCatalogImplemented`, `offlineTestable`). **Hard Ceiling ≤ 7 core slots:** (1) Base Logger (`PinoLogger`), (2) `TenantContext`/DataSource/`BaseTenantEntity`+`TIMEOUT_CONFIG`, (3) `ApiResponse<T>`/`PaginationMeta`/`@RagResponse`, (4) Auth Guard/`UserRole`/`FeatureFlagService`, (5) Event Publisher/Outbox, (6) Distributed Lock, (7) Cache/Rate Limiter. Sub-module keeps local `{submodule}-constants/[role]-[submodule]-events.constants.ts` (host aggregates into `src/core/event-registry.constants.ts`).
  8. Sub-folders `{capability}-{artifact}/` vs files `[role]-[submodule]-[desc].[type].ts`.
  9. Universal 1:1 mapping FE `snake_case` → BE `kebab-case`.
  10. **Clarity-Over-Brevity Naming:** Zero penalty for long descriptive names (`seat-allocation-and-booking/`, `shift-timings-and-slot-management/`, `locker-assignment-and-key-tracking/`). **5-Second Comprehension Invariant.** Banned truncations (`seat-alloc`, `crm-enq`, `acc-ast`, `stf-rost`, `inv-eqp`, `bio-sync`) & lazy names (`tab1`, `main`, `default`, `api`, `details`, `common`, `shared`, `temp`, `misc`).
  11. **Zero Flat Submodule Dumping:** Never dump sub-modules directly under `{role}-modules/`.
  12. **Anti-Action Nano-Module Ban:** Never create sub-modules for single CRUD actions (`crm-enquiry-add/`, `member-create/`, `asset-maintenance-add/`). Actions are controller routes/methods/DTOs inside parent entity sub-module.
  13. **Single-Domain Purity & Anti-Conjoined-Twin Law:** Universal ban on `*-{domainA}-and-{domainB}/` merging distinct bounded contexts (`billing-and-finance`, `crm-and-members`, `staff-and-payroll`, `attendance-and-calendar`, `inventory-and-accounting`). **3-Point Domain Independence Test** (split if ANY is true): (a) different core DB tables/lifecycles; (b) different personas/API consumers; (c) different external vendors/protocols. **No force-fitting** unrelated features (create dedicated Tier-3 domain). **Code-First Forensic Naming** (inspect actual entities/tables first; never buzzwords). **Physical Resource Composite Exception** only when resources share one atomic reservation TX (e.g., `admin-seat-shift-locker/`). Banned buzzwords/junk-drawers: `engagement`, `retention`, `growth`, `insights`, `operations`, `management`, `general`, `facilities`, `resources`, `misc`, `tools`, `actions`, `hub`, `portal`, `services`, `data`.
  14. **Zero Domain Count Lock:** No rigid numeric domain count/ceiling per role.
  15. **Domain Promotion Law:** Capability with **3+ distinct complex workflows, entities & API contracts** promotes to its own Tier-3 domain (never conjoin unrelated contexts).
- **Cross-Feature Workflow Exception:** Genuinely atomic workflows spanning *separate* domains belong in an explicit orchestration module under `src/infrastructure/` or approved workflow boundary (single-domain multi-step atomic writes stay in `{submodule}-services/{role}-{submodule}-orchestrator.service.ts`). Must: (1) use published interfaces only (never sibling repos); (2) document in every affected domain's `-dependencies.md` and `{submodule}-backend-feature.md` §16; (3) define TX boundary, failure, idempotency, emitted events; (4) zero direct sibling imports; (5) use outbox event if atomicity isn't required.
- **0B / 0C — Write Boundary & Failure Conditions:** Default writable scope = `[owning-feature]/**`. Fails if editing unrelated modules, creating sibling business imports, moving logic to domain root, or editing sibling queries/mocks. Declared runtime event deps (`Rule 49`) are explicitly allowed.
- **0D — Namespace Prefixing:** Top-level role container = `backend-{role}/`, child domain = `{role}-{domain}/` (never double `backend-` prefix). Tests: `backend-e2e/backend-{role}-e2e/`, `backend-selenium/backend-{role}-selenium/`.
- **0E — Modular Monolith (Not Microservice):** Feature modules use `.forFeature()` ONLY — NEVER `.forRoot()`, `.forRootAsync()`, isolated DB pools, global Config/Redis init. Django apps rely on `settings.py`.
- **0F — Anti-Double-Prefixing:** Artifact sub-folders use capability stem only (`invoices-controllers/`, NOT `admin-billing-invoices-controllers/`); files carry full `[role]-[submodule]-[desc].[type].ts`.
- **0G — Multi-Tenancy Contract [P0 HARD STOP]:**
  - **Tenant Identity:** `gymId` and `branchId` from **JWT payload ONLY** (never body, query, or raw client header).
  - **Dual-Layer Defense:** Layer 1 = DB-per-tenant connection routing via trusted `TenantContext` (`Rule 39`); Layer 2 = mandatory AST `WHERE gymId` (+ `branchId` if `BRANCH_SCOPED`) + `deletedAt: IsNull()` via `TenantAwareRepository<T>` (blocks leaks during pool cache bugs or single-DB `pg-mem` harnesses).
  - **5 Tenant Scope Classifications:** `MASTER_GLOBAL` (`MASTER_DB` only, no gym/branch business data), `GYM_SCOPED` (`gymId` mandatory), `BRANCH_SCOPED` (`gymId` + `branchId` mandatory), `PLATFORM_SCOPED` (Superadmin `MASTER_DB`), `IMMUTABLE_AUDIT` (follows originating record). Every repo method declares its scope; never force `branchId` on gym-wide entities; never run master entity against tenant DataSource.
  - **Absolute Rules:** (1) JWT only; (2) services never accept `gymId`/`branchId` params from controllers; (3) validate route param `:id` against JWT tenant before return.
  - **Response DTO Safety:** Never leak internal `gymId`/`branchId` or cross-tenant IDs unless explicitly contracted.
  - **7-Item Tenant Audit Hard Stop Gate:** (1) JWT extraction at guard; (2) never from body; (3) every find/update/delete scoped; (4) response DTO safe; (5) route `:id` validated vs JWT; (6) negative Tenant A→B tests exist; (7) bulk `WHERE` clauses scoped.
- **0G-A — Approved NPM Package Registry:**
  - *Framework:* `@nestjs/core`, `@nestjs/common` (banned: raw Express, standalone Fastify).
  - *ORM:* `typeorm` + `@nestjs/typeorm` (banned: Prisma, Sequelize, Drizzle).
  - *DB Driver:* `pg`; test-only `pg-mem`/`@nestjs/testing` (banned: `mysql2`, `better-sqlite3`).
  - *HTTP Client:* `@nestjs/axios`, `axios`, `rxjs` (`firstValueFrom`) (banned: unconfigured global `fetch`, raw `http.request`).
  - *Resilience:* `opossum` or `src/core/resilience/circuit-breaker.ts` (banned: unguarded retries without open/half-open state).
  - *WebSockets:* `@nestjs/websockets`, `@nestjs/platform-ws`, `@nestjs/platform-socket.io`, `@socket.io/redis-adapter` (banned: single-node in-memory WS).
  - *i18n:* `nestjs-i18n` (banned: external SaaS `i18next`, hardcoded strings).
  - *Validation:* `class-validator`, `class-transformer` (banned: Joi, Yup, Zod for business DTOs; Zod permitted ONLY for env/config schema).
  - *Redis:* `ioredis` (banned: `redis` npm v4). *Queue:* `bullmq` (banned: `bull`, `agenda`, `bee-queue`).
  - *Logging:* `nestjs-pino`, `pino` (banned: Winston, `console.log`). *Config:* `@nestjs/config` + Zod (banned: direct `dotenv`). *JWT:* `@nestjs/jwt` (banned: direct `jsonwebtoken`). *Docs:* `@nestjs/swagger`.
  - *Unit Test:* `jest`, `@nestjs/testing`, `pg-mem` (banned: mocha, vitest, jasmine, `sqlite3`). *E2E:* Python `pytest` + `httpx` (banned: Jest E2E, Supertest).
  - *Infra Matrix:* `helmet`, `compression`, `prom-client`, `@opentelemetry/api` + `sdk-node`, `sharp`, `@aws-sdk/client-s3`, AES-256 (`crypto`/approved wrapper), `eslint-plugin-boundaries`/`no-restricted-imports`, `gitleaks`, CI SAST/SCA, `husky`+`lint-staged`.
  - *Django Equiv:* `djangorestframework`, `celery`, `django-redis`, `python-jose`/`djangorestframework-simplejwt`, `pytest-django`, `httpx`. Existing non-conflicting repo deps honored (`Rule 77`).
- **0G-B — Seed File Specification:** Reference DB seeds in `{submodule}/{submodule}-seeds/[role]-[submodule]-[desc].seed.ts`; harness seeds in `{submodule}-tests/harness/{submodule}.seed.ts`. Export `export async function seed[Role][Submodule][Desc](dataSource: DataSource): Promise<void>`. Strictly idempotent (`upsert`/existence check), transactional, reference/initial data only (no prod-only/demo bloat). **Permission-Catalog Sync Idempotency:** RBAC keys & default grants synced idempotently during deploy alongside migrations (never manual post-deploy SQL).
- **0G-C — Redis Responsibility Decision Table:**
  - API cache 5–60m → Redis Cache (`ioredis` + TTL); never Pub/Sub or Streams.
  - Background email/SMS → BullMQ job; never Pub/Sub.
  - Critical durable domain event → Redis Streams; never Pub/Sub.
  - Real-time metric broadcast → Redis Pub/Sub; never Streams.
  - Prevent double-payment → Redis Distributed Lock; never Streams/BullMQ.
  - Rate limit per user/IP → Redis Cache + sliding-window TTL; never BullMQ.
  - Session / token blacklist → Redis Cache + TTL; never Pub/Sub.
  - **Infra Plumbing vs `GET` Caching:** Separate rate-limit/RBAC/locks/idempotency/outbox plumbing from opt-in read-through `GET` caching (`X-Cache: HIT | MISS | BYPASS`). Mutating idempotency replay MUST use `X-Cache: IDEMPOTENCY_HIT`. `REDIS_ENABLED=false` noop permitted outside prod only; production MUST fail fast if Redis down/misconfigured (verify `rediss://` TLS + password + CA).
- **0G-D — Strict Sub-Folder Placement:** Zero loose business `.ts` files at domain or sub-module root. Domain root allows ONLY `[role]-[domain].module.ts` + master `.md` docs (+ optional `-collection.json`).
- **0H — Canonical Naming SSOT:**
  - Role container: `backend-{role}/` (NOT `admin/`, `backend_admin/`).
  - Domain module: `{role}-{domain}/` (NOT `members/`, `admin-admin-members/`).
  - Autonomous sub-module: `{submodule}/` matching `{domain}-{capability}` (NOT `tab1/`, `api/`, `shared/`, `common/`).
  - Artifact sub-folders: `{capability}-{artifact}/` (NOT `admin-directory-services/`, `common/`).
  - Files: `[role]-[submodule]-[desc].[type].ts` (NOT `directory-command.controller.ts`). Exempt: `{submodule}.module.ts`, `{submodule}-backend-{feature,forbidden,contract}.md`, `contracts/*`, `AI_REPAIR_SCOPE.md`, `src/core/*`, `src/infrastructure/*`, `{role}-core/*` (`[role]-core-*.ts`), `backend-e2e/`/`backend-selenium/` Python helpers (`snake_case`, `Rule 112`/`112C`).
- **0I — Strict Maximum Nesting Depth Law:** Hierarchy stops at Tier-4 `{submodule}/`. Business depth = 1; **zero sub-submodules** (e.g., `members-directory/directory-export/` banned). Permitted leaf sub-dirs: `{submodule}-tests/{harness,fixtures,unit,integration}/`, `{submodule}-locales/{en,hi}/`, `contracts/`. **5-Gate Qualification Matrix:** (1) FE tab/route isomorphism; (2) independent entity/TX lifecycle; (3) Goldilocks **5–20** TS/Py source files (exclude `.md`, `.gitkeep`, JSON; nano `<3` banned; mega `>25` w/ 3+ lifecycles split); (4) standalone testability; (5) DI & sibling isolation.

---

## E. Rules `1`–`40` (Detailed Normative Specifications)

- **Rule 1 — Domain-Aligned Decomposition & Sub-Folder Standard:** One business flow per micro-file; all folders `kebab-case` (never Pascal/camel/`snake_case`). Mandatory artifact folder names: `{submodule}-services/`, `-controllers/`, `-repositories/`, `-dto/`, `-mappers/`, `-domain/`, `-types/`, `-constants/`, `-exceptions/`, `-locales/`, `-jobs/`, `-adapters/` (banned: `service/`, `services/`, `svc/`, `controller/`, `ctrl/`, `repo/`, `data/`, `dto/`, `dtos/`, `schemas/`, `mapper/`, `utils/`, `domain/`, `models/`, `entities/`, `types/`, `interfaces/`, `typings/`, `constants/`, `enums/`, `config/`, `exceptions/`, `errors/`, `_locales/`, `i18n/`, `jobs/`, `workers/`, `queues/`, `adapters/`, `external/`, `integrations/`).
- **Rule 2 — Filenames, Role Container & `{role}-core/` Restriction:** Descriptive `[role]-[submodule]-[desc].[type].ts`; exported class = PascalCase match. `backend-{role}/` MUST hold ONLY `{role}-core/` and `{role}-modules/` (never place features directly under `backend-{role}/`). `{role}-core/` permits ONLY guards, decorators, interceptors, pipes, middleware, role root module, `{role}-core-feature-flag.service.ts` (`Rule 108`), and **conditional `{role}-migrations/`** (multi-table cleanup/enum sync or role-core infra tables like `{role}_idempotency_keys` ONLY — omit if unused, never empty). Forbidden in `{role}-core/`: business services, feature helpers, repos, DTOs, entities, domain models. Global un-prefixed exception: `src/core/` & `src/infrastructure/` (pure plumbing only, zero business logic). **Mandatory sub-module dirs (create w/ `.gitkeep` even if empty):** `-controllers/`, `-services/`, `-repositories/`, `-dto/`, `-types/`, `-constants/`, `-exceptions/`, `-domain/`, `-mappers/`, `-tests/{unit,fixtures,harness}/`, `contracts/`, plus root `AI_REPAIR_SCOPE.md`. **Conditionally required (when artifact exists):** `-locales/`, `-jobs/`, `-adapters/`, `-migrations/`, `-seeds/`.
- **Rule 3 — Validation & DTO Isolation:** `class-validator` DTOs (Django: Forms/Serializers; Env: Zod). Keep validation out of business services. **Format & Query Ceiling Parity:** Email regex, phone/PIN digits/length, password rules, and query `@Min`/`@Max` bounds (`page`, `limit`, filter enums, sort allowlists) MUST match FE defaults 1:1 (e.g., dropdown `limit=50` never rejected with `400`).
- **Rule 4 — Interface & Type Isolation:** Dedicated `*.types.ts` inside `{submodule}-types/` (no inline dumps, no generic `interfaces.ts`).
- **Rule 5 — Centralized Constants:** Extract magic strings, error messages, numbers, defaults into `{submodule}-constants/[role]-[submodule].constants.ts`.
- **Rule 6 — Centralized Custom Exceptions:** `[Role][Submodule]*Exception` extending framework HTTP base (`HttpException` / `BadRequestException` / DRF `APIException`) inside `{submodule}-exceptions/[role]-[submodule].exceptions.ts` with structured `errorCode`. Never `throw new Error()`.
- **Rule 7 — Repository Pattern & Concern-Based Splitting:** Approved ORM only (TypeORM+PG or Django ORM+PG; no Prisma, no 2nd ORM); ORM stays behind repo layer. **Concern-based splitting is default:** `[role]-[submodule]-read.repository.ts`, `-write.repository.ts`, `-search.repository.ts`, `-analytics.repository.ts`. Single `[role]-[submodule].repository.ts` ONLY if `<5` query methods (justify in feature doc); any repo `>200` lines MUST split. **Forbidden:** method-level over-fragmentation (`member-find-by-id.repository.ts`), `member-query.repository.ts` (`query` reserved for CQRS controllers), `member.repository.ts` (missing role).
- **Rule 8 — Edge Cases, Outbox, Orchestrator, Registration, WET & Adapters:**
  - *A (Cross-Module Events):* Durable events via Redis Streams (never in-process emitters or Pub/Sub).
  - *A.1 (Transactional Outbox):* Single DB TX performs domain mutation + inserts `events_outbox` row → commit once → relay worker publishes to Redis Streams → mark published post-ack → idempotent at-least-once consumers. **8 Mandatory Event Fields:** `eventId` (UUIDv4), `eventName` (`SCREAMING_SNAKE_CASE` 3-part), `eventVersion`, `tenantScope` (`gymId`, `branchId`), `aggregateId`, `occurredAt` (ISO-8601 UTC), `correlationId`, `payload`.
  - *B (Transactions / Orchestrator / External & Cross-DB Sagas):* Name `[role]-[submodule]-orchestrator.service.ts` inside `{submodule}-services/` (class matches PascalCase; banned: `facade.service.ts`, `workflow.service.ts`, `transaction-handler.service.ts`, `*.facade.ts`). `Orchestrator → UnitOfWork → Repositories → ORM` for single-DB atomicity only. **External HTTP/Payment/Webhook/SMS calls STRICTLY OUTSIDE DB TX:** (1) TX1 save `PENDING` + outbox → commit; (2) call external API (`TIMEOUT_CONFIG`) outside TX; (3) TX2 update `PAID`/`FAILED` + immutable `ledger_entries` + outbox → commit. **Cross-DB (`MASTER_DB` ↔ `TENANT_DB`):** Outbox + Redis Streams + idempotent consumers/compensating actions (single `QueryRunner` cannot span both DBs).
  - *Module Registration:* Domain root = exactly one `[role]-[domain].module.ts` pure aggregator; sub-module = exactly one `{submodule}.module.ts`. Zero multiple `.module.ts` files per sub-module.
  - *C (WET over DRY):* Ban `src/shared/`, `src/common/`, `{domain}/common/`, `{domain}/shared/`. Duplicate business helpers/DTOs/mappers locally. Core exception ONLY for `src/core/` or `src/infrastructure/` zero-business contracts (`BaseEntity`, `ResponseInterceptor`, `RolesGuard`, logger, `AsyncLocalStorage`, `rate-limit.config.ts`, `event-registry.constants.ts`, `FeatureFlagService`, DB pool config).
  - *D (External Service Adapters):* Wrap 3rd-party SDK/HTTP calls inside `{submodule}-adapters/[role]-[submodule]-[vendor].adapter.ts`.
- **Rule 9 — No Hardcoded HTTP Status Codes:** ALWAYS use `HttpStatus.*` (NestJS) / `rest_framework.status.*` (Django) / `from http import HTTPStatus` (Python `pytest` — NEVER `== 200`). Raw integers appear only on JSON wire serialization.
- **Rule 10 — Dynamic / Absolute Imports:** `@/` → `src/` only; no `../../../...` relative traversal. Match `.js` import specifiers if repo uses Node ESM / `"type": "module"` (`NodeNext`).
- *(Django Appendix: `{submodule}-views/`, `{submodule}-services/`, thin `models.py`/`serializers.py`, framework-native `models.py`/`serializers.py`/`views.py`/`apps.py`/`admin.py`/`migrations/` exempt from prefix, custom subfolders still prefixed.)*
- **Rule 11 — Co-Located Unit Tests vs E2E:** Jest `.spec.ts` + `harness/` + `fixtures/` inside `{submodule}-tests/`. Black-box Python `pytest` E2E strictly outside `src/` in `backend-e2e/`. Never co-locate pytest in NestJS folders.
- **Rule 12 — Swagger / OpenAPI:** Every endpoint annotated (`@ApiTags`, `@ApiOperation`, `@ApiResponse` / `drf-spectacular`).
- **Rule 13 — Config & `.env.example` Parity:** No raw `process.env` / `os.environ.get()` in business logic. Central `@nestjs/config` + Zod fail-fast startup validation. **CLI Parity (`CONFIG_DRIFT` P1):** migration runners/seeds/workers read exact same canonical env keys as app config & single committed `.env.example` (no duplicate active env files).
- **Rule 14 — Structured Logging (`nestjs-pino`):** Never `console.log`/`print()`. Attach: `method`, `route` (template, not raw URL), `statusCode`, `requestId`, `tenantId` (where permitted), `traceId`, `spanId`, `context` (class name), `responseTime`. **STRICTLY FORBIDDEN in logs:** raw `req`/`res`, `Authorization`/Bearer/API keys/session/refresh tokens, passwords/PINs/OTPs/biometrics, request/response bodies, raw PII (phone, Aadhaar, bank, card, email — mask per `Rule 35`).
- **Rule 15 — DI & IoC:** Inject dependencies via DI; never `new MyService()` inside business logic.
- **Rule 16 — API Collections:** `[role]-[domain]-collection.json` in domain root; delivery ZIP root adds aggregated `postman_collection.json`.
- **Rule 17 — Server-Driven Pagination, Sorting & Filtering:** Tabular endpoints MUST paginate + sort (`sortOrder`) + filter (`startDate`, `endDate`, `search`, `status`) in DB (no FE in-memory `.filter()`/`.sort()`). Bounded dropdown/lookup endpoints exempt from pagination (`meta: undefined`), MUST expose real `/options` or list endpoints w/ `@Max(limit)` matching FE callers.
- **Rule 18 — Strict ES Modules:** `import`/`export` ONLY; zero `require()`.
- **Rule 19 — Module-Level Documentation Trio:** At sub-module root (NEVER in `docs/`, `documentation/`, `wiki/`):
  - `{submodule}-backend-feature.md`: YAML frontmatter (`feature`, `owner_role`, `module_version`, `api_contract_source`, `last_verified_date`, `last_verified_commit`, `documentation_status`, `portability_score`) + **ALL 22 Canonical Sections**: (1) Scope & Non-Scope (3+ bullets), (2) Sub-Module Directory & Component Inventory, (3) Controller & Endpoint Inventory, (4) Frozen API Contract, (5) UI-Required Fields Mapping (`82A`), (6) Query & Mutation Flow / Key Sequences, (7) Permissions, RBAC & Tenant Isolation, (8) Data & State Architecture, (9) Repository Layer & Query Methods, (10) Caching Strategy & Redis Key Registry, (11) Event Emitter & Consumer Registry, (12) Background Jobs & Distributed Queue Tasks, (13) Concurrency, Locks & Idempotency Rules, (14) Error & Exception Registry, (15) Security, PII & Audit Logging, (16) Approved External & Infra Dependencies (`NONE` sibling deps), (17) File Responsibility Map & Exceptions, (18) ADR & Known Contract Gaps, (19) Rule Compliance Checklist (35+ items), (20) Standalone Run, Mock & Test Harness (`pg-mem`/mocked `DataSource`, seed, command, 8-state catalog), (21) Module Portability & 4-Step Host Integration Guide, (22) Deliverables & Version History (10/10 ZIP Compliance Gate + Selenium companion/combined/host handoff metadata when web-backed + changelog). **Fails if:** any `TBD`/`N/A`-only section, Purpose `<3` sentences, `<3` concrete edge cases, uncited generic warnings, `"Handles X"` rows, missing any of 22 sections, or stale docs.
  - `{submodule}-backend-forbidden.md` (5 sections: sibling isolation, shared/DRY ban, multi-tenancy/security, DB/query, framework/controller — see `Rule 78` ≥5 rule-cited entries).
  - `{submodule}-backend-contract.md` (frozen HTTP endpoints w/ headers/body/canonical envelope + emitted 8-field domain event schemas).
  - Domain root master docs: `[role]-[domain]-backend-{feature,forbidden,contract}.md` + `-dependencies.md`.
- **Rule 20 — Performance & Network:** Centralized Redis rate limits + response compression (`gzip`/Brotli).
- **Rule 21 — Asset Optimization:** Public raster images served as WebP/AVIF derivatives (SVG allowed for vectors); normalize orientation, strip unsafe EXIF, malware scan (`65`), MIME validate, responsive mobile variants; originals private only if legal/reprocessing needed.
- **Rule 22 — Security Headers, CORS & Protection:** Helmet / `SecurityMiddleware`, strict CORS origin allowlist (no wildcard), XSS strip, ORM parameterization. **Native Mobile CORS Clarification:** CORS protects browsers only; native apps rely on JWT/TLS/authz/tenant/rate-limit/app-version/abuse controls.
- **Rule 23 — Background Jobs:** HTTP responds `<500ms`. Heavy tasks → BullMQ (NestJS) / Celery (Django) + Redis, returning `HttpStatus.ACCEPTED` (`202`). No RabbitMQ/Kafka.
- **Rule 24 — Database Migrations (`synchronize: false`):** TS naming `{timestampMs}-{Role}{Submodule}-{Description}.ts` in `{submodule}-migrations/`; Django `{NNNN}_{role}_{submodule}_{description}.py`. Classify `ADDITIVE`/`REVERSIBLE` (accurate `down()`) vs `DATA_TRANSFORMING`/`IRREVERSIBLE` (guarded failing `down()` + forward-fix recovery plan). Two-phase drops; `NOT NULL` requires `DEFAULT`; backward-compatible for v1 clients. **11-Item Migration Hard Stop Gate:** naming & DB-tree separation; owned tables only (`39A`); safe recovery `down()`; no drop+re-add same migration; no `NOT NULL` w/o `DEFAULT`; constraints `<=63 bytes` & zero cross-DB FKs (`39B`/`60`/`100`); registered in explicit registry (`24A`); Django committed; tested on fresh empty + upgraded DB (zero runtime `ALTER TABLE` hotfixes/regex DDL); static SQL/entity/migration parity (`90` Gate 5); orphan-migration check (`24A`/`24C`).
- **Rule 24A — Explicit Ordered Migration Registry:** One explicit ordered registry per DB target (e.g., `master-runtime-migrations.registry.ts`, separate `TENANT_DB` manifest). **NO wildcard globs.** Same-PR registration in chronological order. One CLI command (`npm run db:migrate`, plus `--list` dry check) builds `0 → latest`. Non-migration helper/evidence scripts excluded from timestamp pattern & registry.
- **Rule 24B — Read-Only Schema Snapshot & Truth Hierarchy:** NEVER collapse history into one editable giant migration. Truth order: (1) Live DB (`\dt`/`\d+`), (2) Auto-generated read-only `pg_dump --schema-only`, (3) Latest registered migrations (incl. drift `Add*`/`Alter*`/`Reconcile*`) + `*.entity.ts`. Proposed design docs (`database-architecture/*.md`) carry `PROPOSED — NOT DEPLOYED` banner — NEVER trust them for SQL.
- **Rule 24C — Registry & DB-Boundary Parity + Two-Tier Split:** Tests verify registry→disk ordering, zero orphan files, explicit `MASTER_DB` vs `TENANT_DB` tracking (document early convergence as debt, never claim full split). **Tier A (static pre-commit ~2–3s):** `sql-schema-parity-audit` (tables/cols/SQL). **Tier B (CI/Docker real PG):** `database-schema.integration.test.*` booting empty PG `0 → latest`, diffing `information_schema`/`pg_catalog` vs ORM for types, `NOT NULL`, defaults, FKs, UQs, indexes. **Enum-vs-CHECK Parity [P0]:** 100% label match (forward `DO $enum_sync$ ... ALTER TYPE ... ADD VALUE IF NOT EXISTS`); derive expected counts dynamically or update same PR.
- **Rule 25 — Graceful Shutdown & Health:** `/health` or `/ping`; handle `SIGINT`/`SIGTERM` (stop accepting, drain active, close DB/Redis/queues cleanly).
- **Rule 26 — URI API Versioning:** `/api/v1/...` globally (`/health`, `/health/live`, `/health/ready`, `/metrics` exempt).
- **Rule 27 — Three-Tier Testing Strategy:** (1) Jest `.spec.ts` unit/harness co-located inside `{submodule}-tests/`; (2) Python `pytest` black-box API E2E in mirrored `backend-e2e/backend-{role}-e2e/{role}-modules/{role}-{domain}/{submodule}/test-[role]-[submodule]-e2e.py`; (3) Python Selenium UI behavior in mirrored `backend-selenium/backend-{role}-selenium/.../test-[role]-[submodule]-selenium.py`. Never overlap tiers.
- **Rule 28 — Canonical `ApiResponse<T>` Envelope:** Single JSON shape (`?format=rag` emits `text/markdown; charset=utf-8` dynamically when `req.query.format === 'rag'`). Discriminated union:
  - `ApiSuccess<T>`: `{ success: true, message: string, data: T, meta?: PaginationMeta, requestId: string, statusCode?: HttpStatus | number }` (`meta` omitted on non-paginated lists, never `{}`).
  - `ApiFailure`: `{ success: false, message: string, data: null, error: string, errorCode: string, statusCode: HttpStatus | number, requestId: string, validationErrors?: ValidationErrorItem[] }` (`validationErrors` on `400` DTO failures only; `422` only if approved; `data` ALWAYS `null`).
  - Global `ResponseInterceptor` + `ValidationExceptionFilter` — never hand-wrap in controllers/services.
- **Rule 29 — Soft Deletes:** `is_deleted` / `deleted_at` by default; repo-layer default filter (`deletedAt IS NULL` / `withDeleted(false)`). **Permanent Exemptions:** Rule 118 `events_log` & Rule 119 `ledger_entries` (append-only, NO `deleted_at`). Legal erasure/anonymization only via audited background jobs (`Rule 35`, `110`).
- **Rule 30 — Audit Trail:** `audit_logs` on every meaningful state change (`actor_id`, `actor_role`, `action`, `entity_type`, `entity_id`, `old_value`, `new_value`, `ip_address`, `timestamp`). Scrub PII/passwords/tokens/govt IDs before save. Integrate at mutation layer (repo/orchestrator/signals), NOT HTTP interceptors alone (must cover jobs, consumers, schedulers, webhooks, internal commands).
- **Rule 31 — Idempotency:** **SUPERSEDED BY RULE 103** (record status `SUPERSEDED`; enforce via `Rule 103`).
- **Rule 32 — Observability (3 Pillars):** Structured JSON Logs (`14`), Prometheus Metrics `/metrics` (`prom-client`: count, latency histograms, error rates, queue depth, DB pool), OpenTelemetry Distributed Traces (`correlation_id`, `duration_ms`, `status`).
- **Rule 33 — Secret Management:** `.env` local dev only (in `.gitignore`); staging/prod via Secrets Manager/Vault/Key Vault; fail fast on missing secret; support rotation/hot-reload.
- **Rule 34 — Query Optimization (N+1 & Indexes):** Eager load/JOIN (`relations`/`leftJoinAndSelect`; Django `select_related`/`prefetch_related`); no loop queries; explicit migration-defined indexes for FKs & frequent `WHERE`/`ORDER BY`; slow query log `>100ms`.
- **Rule 35 — GDPR & Data Privacy:** Data minimization, hash passwords (`bcrypt`/`argon2`), tokenize cards, right-to-erasure anonymization job, auto-retention purge job, masked PII in logs (`r***@gmail.com`).
- **Rule 36 — Defensive Programming & Fail-Fast:** Validate at controller (DTO), assert non-null at service (custom exception), enforce DB constraints (`NOT NULL`, `UNIQUE`, `CHECK`, FK). Wrap TX/external/queue ops in `try-catch`: explicit TX rollback + structured logger w/ `traceId` before throwing typed `HttpException`.
- **Rule 37 — Strict Edge Payload Validation:** Global `ValidationPipe` `{ whitelist: true, forbidNonWhitelisted: true, transform: true }`; default JSON body limit **`1mb`** (override per-endpoint per `Rule 72`).
- **Rule 38 — Domain-Driven Grouping & FE-First Name Lock:** Mirror FE 4-tier hierarchy 1:1 (`snake_case` → `kebab-case`, zero semantic rename); route `/api/v1/{role}/{module}/...` (public `/api/v1/{module}/...`, no mixing); role-plane purity (`superadmin`/`MASTER_DB` vs `admin`/`manager`/`TENANT_DB`); zero flat dumping; zero action nano-modules; canonical ERP bounded contexts; banned junk-drawers (`operations`, `management`, `general`, `facilities`, `resources`, `misc`, `tools`, `actions`, `hub`, `portal`, `services`, `data`); Aggregate Root Mutation Test; zero domain count lock.
- **Rule 39 — True Multi-Tenancy (Database-per-Tenant):** `MASTER_DB` (`MASTER_GLOBAL`/`PLATFORM_SCOPED`: identities, auth, `gyms`, `saas_plans`, `saas_subscriptions`, global flags) vs dedicated `TENANT_DB` per gym (`tenant_db_101`, same PG server unless specified). Trusted flow ONLY: `Request → JWT auth → actor validation → server authz → trusted TenantContext (AsyncLocalStorage) → DataSource router`. **NEVER trust raw `x-tenant-id`, body, query, or route params.** Superadmin switch requires short-lived server-signed tenant token or newly issued JWT. **Lifecycle State Machine:** `REQUESTED → PROVISIONING → MIGRATING → VERIFYING → ACTIVE` (failure states: `PROVISIONING_FAILED`, `MIGRATION_FAILED`, `SUSPENDED`, `DELETION_PENDING`). Idempotent provisioning, no traffic pre-verify, bounded LRU DataSource cache + idle eviction + total pool budget (`63`). Combined with Layer 2 `gymId` predicate (`0G`).
- **Rule 39A — Single Authoritative Table Ownership:** Exactly ONE `(role, domain-module/submodule)` (or `src/core/`, never `{role}-core/`) owns each physical PG table's entity & DDL migrations. Zero competing entities/DDLs across roles. Declare `MASTER_DB` vs `TENANT_DB` placement; document owned/read-joined/logical cross-DB/event deps. **Relational columns over `jsonb`** (`jsonb` ONLY for opaque metadata, raw webhook payloads, immutable snapshots).
- **Rule 39B — Tenant-Safe Foreign Keys:** Same-DB (`MASTER↔MASTER` or `TENANT↔TENANT`) MUST declare physical `FK_[table]_[ref_table]_[col]` (`<=63 bytes`). **Cross-DB physical FKs (`MASTER↔TENANT` or tenant↔tenant) STRICTLY FORBIDDEN** — use indexed logical `UUID` columns validated in service/event code.
- **Rule 40 — Multi-Medium Sending (Proof of Delivery):** Critical proofs (bills, receipts, reports, alerts) support ≥2 mediums (e.g., WhatsApp + Email, SMS + Email) w/ mandatory fallback/default + explicit `deliveryMedium` param.

---

## F. Rules `41`–`90` (Detailed Normative Specifications)

- **Rule 41 — Transaction Locks & Races:** Pessimistic (`lock: { mode: 'pessimistic_write' }` / `select_for_update()`) or Optimistic (`version`/`revision`) locking on concurrent money/seat/inventory mutations. **0-Row Conditional `UPDATE` Rule:** When guarded `UPDATE ... WHERE id=? AND status=?` (or `revision=?`) affects `0` rows, re-check row existence in same scope → throw **`409 Conflict`** if exists in conflicting/already-transitioned state; return `null`/`404` ONLY if row truly absent.
- **Rule 42 — Distributed Cron:** NEVER `setInterval`, `node-cron`, or unlocked `@Cron()`. Use BullMQ (NestJS) / Celery Beat (Django) backed by Redis or Redlock/ShedLock; jobs must still be idempotent/deduplicated.
- **Rule 43 — True E2E Test DB Isolation & Lifecycle:** Dynamic isolated test tenant/DB per run (never dev/prod DB); auth via verified test JWT (never `x-tenant-id`). Full lifecycle: `POST (201 real ID) → GET by ID (200) → PATCH (200) → DELETE (200) → follow-up GET (404)`.
- **Rule 44 — Centralized Rate Limit Tiers:** `rate-limit.config.ts` (e.g., Public Auth 5/min, Auth Read 100/min, Export 2/min). Reference tier constants; zero hardcoded numbers in controllers.
- **Rule 45 — Webhook Signature Verification:** Verify provider-documented cryptographic signature & replay/timestamp bounds (do NOT assume HMAC universally — follow provider SDK). Human review required (`Rule 93`).
- **Rule 46 — Input Sanitization:** Separate from validation: strip HTML/script tags from free text, trim whitespace, lowercase email, canonicalize phone before save.
- **Rule 47 — Circuit Breaker:** Wrap external adapters (`{submodule}-adapters/`) in circuit breaker (`opossum`/core breaker); open state fails fast w/ `HttpStatus.SERVICE_UNAVAILABLE` (`503`) + fallback queue.
- **Rule 48 — CQRS Lite:** Split read (`GET` → `[role]-[submodule]-query.controller.ts`) vs write (`POST/PATCH/PUT/DELETE` → `[role]-[submodule]-command.controller.ts`).
- **Rule 49 — Explicit Module Dependency Graph:** Domain root `[role]-[domain]-dependencies.md` (+ sub-module `§16`). List ALL published/consumed runtime events (no undeclared subscriptions; validate payload at consumer).
- **Rule 50 — Event Naming & Single Global Registry:** Exactly 3 `SCREAMING_SNAKE_CASE` segments `DOMAIN.ENTITY.ACTION` (never `MEMBER_REGISTERED` or `MEMBER.REGISTERED`). Host has EXACTLY ONE `src/core/event-registry.constants.ts` (no loose secondary registries). Sub-modules keep local `{submodule}-constants/[role]-[submodule]-events.constants.ts` + declare in `required-core-contracts.json`.
- **Rule 51 — API Changelog & Deprecation:** Never delete breaking endpoints immediately; emit `Deprecation` + sunset header, document in `INTEGRATION_GUIDE.md` §1 (Changelog) & §2 (Endpoint Matrix) — zero loose root changelog files.
- **Rule 52 — JWT Session, Refresh Rotation & Mobile Storage:** Access token short-lived (~15m) & **compact payload ONLY** (`sub`, `role`, `tenantScope`, `deviceSessionId`, `tokenVersion`/`permVersion` — NEVER embed large permission arrays!). Refresh tokens rotate every refresh; reuse revokes device session + flags breach + immutable audit. Web: `Secure`, `HttpOnly`, `SameSite` cookies (no JS access). RN mobile: OS Keychain / Keystore (`react-native-keychain`) — NEVER AsyncStorage/Redux/Zustand/logs/URLs; bind to `deviceSessionId` w/ per-device & global revocation. DB stores refresh token **hashes only**; Redis revocation + DB reconciliation; never leak tokens in logs/errors/Swagger.
- **Rule 53 — Sensitive Field Encryption at Rest:** AES-256 app-layer encryption (`@Encrypted` / `EncryptionService`) for Aadhaar, bank accounts, medical notes (hashing alone insufficient).
- **Rule 54 — Brute Force & Account Lockout:** 5 failed logins → temporary Redis lockout + audit log entry.
- **Rule 55 — Deterministic Seeds:** Follow `0G-B`; master seed script orchestrates dependency order.
- **Rule 56 — Strict Null Safety in Repos:** `findById()` returns `Entity | null`; `findByIdOrThrow()` throws custom `[Role][Submodule]NotFoundException`.
- **Rule 57 — `AsyncLocalStorage` Context Propagation:** Store `tenant_id`, `user_id`, `trace_id` at request boundary; pull in deep layers (no 5-layer prop drilling).
- **Rule 58 — Standardized Base Entities:** `src/core/entities/` → `BaseMasterEntity` (`id` UUID, `createdAt`, `updatedAt`, `deletedAt`) for `MASTER_DB`; `BaseTenantEntity` extends it w/ `gymId` + optional `branchId` (`TENANT_DB`). **Immutable exception:** `events_log` & `ledger_entries` use immutable base without `deletedAt`.
- **Rule 59 — API Response Time SLA Categories:** Declare in OpenAPI or `src/core/config/endpoint-sla.registry.ts` (CI-validated): Tier 1 Real-Time `<50ms`; Tier 2 Standard CRUD `<200ms`; Tier 3 Complex `<500ms` sync ceiling; Tier 4 Async `>500ms` (`202 Accepted` + `jobId` in `<500ms`).
- **Rule 60 — Foreign Key Naming:** DB `snake_case` ↔ TS `camelCase` (`@Column({ name })`, `@JoinColumn({ name, foreignKeyConstraintName })`). 3-part FK **`FK_[table]_[referenced_table]_[column]`**, strictly **`<= 63 bytes`** (2-part `FK_[table]_[ref]` deprecated).
- **Rule 61 — Dead Letter Queue (DLQ):** Every BullMQ/Celery queue has DLQ for retry-exhausted jobs (inspect & replay; never silently discard).
- **Rule 62 — Explicit Return Types:** Every service & repo method declares explicit return type (`Promise<...>`); zero implicit `any`.
- **Rule 63 — DB Connection Pool Budget:** No defaults. Explicit `max` (`5–10` per tenant DataSource so aggregate across ALL active tenant pools `<= pg max_connections`!), `min`, `idleTimeoutMillis: 30000`, `connectionTimeoutMillis: 5000`, `statement_timeout: 10000` (reports override via `SET LOCAL`), `idle_in_transaction_session_timeout: 15000`. Verify exact installed TypeORM/`pg` option names.
- **Rule 64 — Structured Machine-Readable Error Codes:** `DOMAIN.ENTITY.REASON` in `SCREAMING_SNAKE_CASE`.
- **Rule 65 — File Upload Security:** MIME validation (not extension alone), strict size limits, cloud storage (S3 — never local disk), discard original filename → UUID key.
- **Rule 66 — Table Naming:** `plural_snake_case`; junctions alphabetical (`member_plans`); no `tbl_` prefix; explicit `@Entity('table_name')`.
- **Rule 67 — Mutual Contract Freeze (FE-First Sequence):** FE UI Data Requirements → API Contract → FE TS + Zod → MSW → Mutual Freeze (copied into `-backend-feature.md` per active module) → BE DTO + Swagger → BE impl. No minimal DTOs, no unilateral renames.
- **Rule 68 — Health Check Depth:** `/health/live` (process 200), `/health/ready` (DB/Redis reachable), `/health/deep` (full deps, non-public).
- **Rule 69 — Strict Compilation:** TS `strict: true`, no `implicitAny`/`implicitThis`, zero `@ts-ignore`/`@ts-nocheck`. Django `mypy --strict`, zero `# type: ignore`.
- **Rule 70 — No Raw `any` from ORM:** Immediately map query-builder/raw SQL outputs to typed DTO/Entity. Normalize `query()` `UPDATE`/`DELETE ... RETURNING` (`[rows, affected]` tuple on TypeORM 1.x/`pg` vs flat `rows[]`) via ONE central `extractReturningRows()` helper matching installed TypeORM major version.
- **Rule 71 — UTC Storage & Tenant Business Timezone:** Store DB timestamps in UTC; transmit ISO-8601 strings (never Unix epoch ms or local strings). Domain day boundaries/expiry/opening hours/cutoffs/scheduled notices/daily reports compute in tenant's IANA `businessTimezone` (e.g., `Asia/Kolkata`), never device TZ. Date-only fields use `YYYY-MM-DD`.
- **Rule 72 — Per-Endpoint Payload Size Limits:** Default `1mb` (`Rule 37`); declare larger limits per controller decorator (`10mb` images, `50mb` CSV bulk imports).
- **Rule 73 — Currency Storage:** Integer smallest unit (paise/cents; JPY=1); never float/double; paired ISO-4217 `currency`; zero symbols/div-by-100 on backend (see `Rule 109`).
- **Rule 74 — Mechanical Isolation Tooling:** ESLint `eslint-plugin-boundaries` / `no-restricted-imports` (NestJS) or `import-linter` (Django) blocking cross-module imports in CI.
- **Rule 75 — Hard File-Size Ceilings:** Controller **200** | Service **300** | Repository **200** | Entity/DTO **150** | `.module.ts` **100** | Utilities/Mappers **120** lines. **Controlled Exception:** max **`1.5×`** standard ceiling (e.g., 450 service / 300 controller), documented in `§17`, explicit justification, plus `// ARCHITECTURE-EXCEPTION: Rule 75 [justification] [review-date]`. Above `1.5×` = `NON_COMPLIANT` always.
- **Rule 76 — Responsibility Comment:** Top line of every controller/service/repo: `// RESPONSIBILITY: ...` (`# RESPONSIBILITY:` Python).
- **Rule 77 — Dependency-Addition Guardrail:** Stop before any `npm install`/`pip install` without explicit approval. Precedence: (1) existing non-conflicting repo `package.json`/`requirements.txt` (`SUPPLIED_AND_VERIFIED`; banned infra still `STACK_CONFLICT`); (2) `0G-A` locked registry for new code; (3) AI speculation banned. Unapproved → `EXTERNAL_DEPENDENCY_REQUIRED` and ask owner.
- **Rule 78 — Forbidden Patterns File Quality:** Both domain root `[role]-[domain]-backend-forbidden.md` and sub-module `{submodule}-backend-forbidden.md`: **≥ 5 concrete module-specific entries**, each with forbidden action, consequence, and exact Rule citation (zero generic boilerplate).
- **Rule 79 — Data Flow Direction Comment:** Immediately under `RESPONSIBILITY:` → `// FLOW: Controller -> Service -> Repo -> ...` (`# FLOW:` Python) reflecting real execution path (not decorative/stale).
- **Rule 80 — Exhaustive Method Documentation:** JSDoc (TS) / docstring (Python) on ALL service, repo, adapter, and private helper methods: (1) behavior, (2) every non-trivial arg, (3) exact return type/semantics, (4) custom exceptions/errors, (5) rationale for complex decisions.
- **Rule 81 — Mock-First / Stub-First Safety:** Stub routes return realistic `ApiResponse<T>` matching final contract + `// STUB: [issue-link]` / `// TODO: Replace...`. **Prod Safety:** read-only unless approved sandbox, emit `X-Stub-Response: true` in dev, disabled/replaced pre-prod, contract tests prove parity.
- **Rule 82 — Strict Discriminated Union `data`:** One single typed DTO shape for `data` across all success paths (never polymorphic `{ member, invoice }` bag); errors always `data: null`.
- **Rule 82A — Complete Frontend UI Data Contract:** Response DTO satisfies ALL UI fields (table columns, KPI cards + trend/deltas/SLA/subtitles, charts, filters/search, sort/pagination, live relational dropdowns, details/modals incl. companion creds like `tempPassword`, badges/timelines). **No minimal DTOs, no FE reconstruction** (never force FE to fetch owner/plan names or sum revenue/counts separately), stub parity, contract-change rule (never silently omit or fabricate placeholders — update both sides same PR).
- **Rule 83 — Centralized RBAC & Non-HTTP Authz:** Controller-layer `@Roles(UserRole.*)` + `RolesGuard` reading compact JWT (`permVersion`) and resolving fine-grained permissions from Redis/PG cache (`src/core/constants/auth.roles.constants.ts` — never raw `'admin'` strings, never inline `if (user.role === ...)` in services). Resource checks in `{submodule}-services/[role]-[submodule]-authorization.service.ts`. Workers/consumers/schedulers/webhooks use dedicated application-policy service + trusted execution context.
- **Rule 84 — No Barrel Files (`index.ts`/`index.js`):** Import directly from explicit source file. If a facade is genuinely needed, suffix MUST be `-export.ts`.
- **Rule 85 — Guard Clauses / Early Return:** Flat happy path; **max 2 nesting levels** for conditional logic inside a function (extract helper for level 3+).
- **Rule 86 — Verb Contract Method Naming:** Service / Repo: Create `create[E](dto)` / `create[E](data)`; Read `find[E]ById(id)` / `findById(id)`; Read throwing `find[E]ByIdOrThrow(id)` / `findByIdOrThrow(id)`; List `findAll[Es](filters)` / `findAll(filters)`; Update `update[E](id, dto)` / `updateById(id, input)` or named mutation; Soft-delete `delete[E](id)` / `softDelete(id)`; Exists `does[E]Exist(id)` / `existsById(id)`; Count `count[Es](filters)` / `count(filters)`. Never leak generic ORM `save`/`update`/`create` to services.
- **Rule 87 — Single Responsibility / 20-Line Soft Ceiling:** One business operation per service method (~20-line soft ceiling excluding docs); decompose via private helpers w/ docs or outbox events.
- **Rule 88 — Strict Import Order (Blank-Line Separated):** (1) Node built-ins → (2) framework core → (3) 3rd-party → (4) internal infra (`@/infrastructure/`, `@/core/`) → (5) module-specific (`@/backend-{role}/...`) → (6) relative (MUST be empty) → (7) `import type { ... }` last.
- **Rule 89 — Domain Object vs ORM Entity Separation (No Unified-Model Shortcut):** `*.entity.ts` ONLY in `{submodule}-repositories/`; pure `*.domain.ts` (zero ORM imports) in `{submodule}-domain/`; distinct Request/Response DTOs in `-dto/`; mandatory `*.mapper.ts` (`toDomain()`/`toEntity()`) in `{submodule}-mappers/` even for simple CRUD.
- **Rule 90 — Automated Security CI/CD Gates:**
  - *Gate 1:* SAST (`Semgrep`/`SonarQube`/`CodeQL`, block Critical/High).
  - *Gate 2:* SCA (`npm audit`/`safety`/`Snyk`, block Critical CVE).
  - *Gate 3:* Secrets (`gitleaks`/`Trufflehog`).
  - *Gate 4:* Strict type check (`tsc --noEmit` / `mypy --strict`).
  - *Gate 5 (Dynamic Static SQL/Entity/Migration Parity):* Auto-parse all `*-migrations/*.ts`, `*.entity.ts`, raw SQL (zero hardcoded allowlists!). Parse decorators with **balanced parens** (never `[^)]*`), match unquoted `name:`, quoted `"name":`/spreads, AND implicit property fallback. Replay migrations chronologically parsing **`up()` ONLY** (never `down()`), tracking `DROP COLUMN`/`RENAME COLUMN`. Don't fail intentional reverse `Migration → Entity` diffs. Types/nullability/defaults/FKs/UQs/indexes verified by `24C` Tier B live PG test.
  - *Gate 6:* FE `url_config` HTTP method + path ↔ BE `@Controller`/OpenAPI 1:1 parity.
  - *Gate 7:* UTF-8 **without BOM** + zero mojibake (`\u00E2\u20AC`, `\u00E2\u2212`, `\u00E2\u2020`, `\u00C2\u00B7`, `\uFFFD`) + `contracts/core-contracts.stub.ts` ↔ host `src/core/*` signature parity.
  - *Committed CI:* Script without committed CI YAML (`.github/workflows/*.yml`/`.gitlab-ci.yml`) or pre-commit hook = `NOT_ENFORCED_IN_CI` (never `COMPLIANT`).

---

## G. Rules `91`–`124` (Detailed Normative Specifications)

- **Rule 91 — Pre-Commit Hooks (`husky`+`lint-staged` / `pre-commit`):** 5 blocking checks: (1) project-wide `tsc --noEmit` / `mypy --strict`, (2) `eslint --fix` / `ruff check --fix`, (3) `prettier --check` / `ruff format --check`, (4) `gitleaks detect --no-git` (staged), (5) **mandatory** static SQL schema parity (`npm run test:sql-parity` whenever raw SQL/migrations exist) + UTF-8 no-BOM/mojibake scan.
- **Rule 92 — ORM Raw Input Injection & Cross-Module Raw SQL Protocol:** Parameterized queries + strict constant allowlist for dynamic sort/filter/column names (zero template interpolation). **WET Cross-Module Raw SQL:** (1) inspect owning module's **latest** `*-migrations/*.ts` (incl. drift `Add*`/`Alter*`/`Reconcile*`), `*.entity.ts`, and live `\d+` (never FE labels, memory, or `PROPOSED` docs); (2) explicit PG enum casts (`'ACTIVE'::public.admin_members_status_enum`); (3) same-DB reads documented in `-dependencies.md` allowed; direct cross-module raw SQL `INSERT`/`UPDATE`/`DELETE` = `NON_COMPLIANT` unless approved contract/UnitOfWork/Saga; (4) run `npm run test:sql-parity`.
- **Rule 93 — Human-in-the-Loop Gate (`CODEOWNERS`):** PR-merge review required for (1) `auth/` & tokens, (2) `@Roles()`/`RolesGuard`/authz services, (3) payments/financial mutations, (4) sensitive migrations (`NOT NULL`/drop/PK), (5) webhook signature verification, (6) tenant provisioning & DataSource routing. PR must include `## Security Impact Analysis`. **Non-blocking during local AI dev.**
- **Rule 94 — Canonical `PaginationMeta` & `PaginationQueryDto`:** `{ total, page, limit, totalPages, hasNextPage, hasPrevPage }` (1-indexed `page`, `total` pre-pagination, computed via shared `buildPaginationMeta()` in `src/core/utils/pagination.utils.ts`, omitted/`undefined` for non-paginated lookups — never `{}`). All paginated DTOs extend `PaginationQueryDto` (`page = 1`, `limit = 20`, `@Max(100)`, `format?: 'json' | 'rag' = 'json'`).
- **Rule 95 — Enum-Driven States & Four-Way Enum Parity Gate [P0]:** Finite fields (`status`, `type`, `role`, `medium`, `priority`) use TS enums in `-constants/` + PG enum + `@IsEnum()` (Django `TextChoices` + `ChoiceField`). Raw SQL/`CASE` expressions cast explicitly (`::table_col_enum`, never `::text`). **100% 4-way match:** (1) Live DB enum/`CHECK` (`ALTER TYPE ... ADD VALUE IF NOT EXISTS`), (2) All migrations (initial + drift), (3) BE constants/entity/DTO (no obsolete labels like `'UNPAID'` when DB expects `'PENDING'`), (4) Client filter `<option value>` & drill-down codes (`SCREAMING_SNAKE_CASE`, never translated UI text).
- **Rule 96 — Scheduled Job Registry:** Register every job in `src/core/scheduled-jobs.registry.ts` (Django: `core/scheduled-jobs-registry.py`) in same PR with 8 fields: `name`, `module`, `file`, `schedule`, `description`, `touchesEntities`, `failureBehavior`, `idempotent` (+ `lastReviewedBy`). Cross-ref in `§12`. DLQ mandatory (`61`). Financial jobs require `Rule 93` review.
- **Rule 97 — Explicit Timeout Tiers (`src/core/config/timeout.config.ts`):** `EXTERNAL_API_DEFAULT_MS: 5_000`, `PAYMENT_GATEWAY_MS: 10_000`, `WHATSAPP_API_MS: 4_000`, `SMS_API_MS: 3_000`, `DB_QUERY_DEFAULT_MS: 3_000`, `DB_QUERY_REPORT_MS: 30_000`, `DB_TRANSACTION_MS: 10_000`, `JOB_STEP_DEFAULT_MS: 30_000`. All HTTP calls pass `timeout`; TypeORM uses parameterized `SET LOCAL statement_timeout = ...` (no `.timeout()` method). Catch `ECONNABORTED`/`ETIMEDOUT` → typed custom exception. Budgets must fit SLA (`59`).
- **Rule 98 — Structured `400` Validation Error Shape:** Global `ValidationExceptionFilter` converts `ValidationPipe` errors to `ApiFailure`: `error: "VALIDATION_ERROR"`, `errorCode: "VALIDATION.DTO.FAILED"`, `statusCode: HttpStatus.BAD_REQUEST` (`400` wire), `data: null`, `validationErrors: [{ field, message }]` (dot-notation for nested e.g. `address.city`). Export narrowed `ValidationErrorResponse extends ApiFailure`.
- **Rule 99 — Immutable Service Layer:** Services NEVER mutate ORM entity fields and call `repo.save()` inline. `save()` is `protected`/`private` inside repo. Services call named intention-revealing repo methods (`suspendById`, `markAsDeleted`, or `updateById(id, applicationInput)` — NEVER pass HTTP DTOs to repo).
- **Rule 100 — Database Constraint Naming (`<= 63 bytes` PG Limit):** `PK_[table]`, `FK_[table]_[ref_table]_[column]`, `UQ_[table]_[cols]` (partial `WHERE deleted_at IS NULL` for soft-deletable), `IDX_[table]_[cols]`, `CHK_[table]_[rule]`, composite `IDX_[table]_[col1]_[col2]`. Truncate deterministically via domain abbreviations or `{54_char_prefix}_{8_char_sha1_hex}` when >63 bytes. Declare indexes/composite UQs explicitly in migrations; mandatory `CHK_` on financial/safety invariants; document all constraints in `§8`.
- **Rule 101 — AI Test Integrity Gate & Linux Case Sensitivity:** Zero placeholder/empty/`expect(true).toBe(true)`/mocking-system-under-test/copied-from-impl/shallow-status tests. Cover happy, validation, not-found, authz, business rule, persistence error, rollback, idempotency, repo call, DTO transform. **Anti-100× Rule:** feed realistic minor units (`300000 → 3000`), never symmetric placeholders (`3000 → 3000`). No `readFileSync('.../*.ts')` inside compiled tests or stale `dist/` specs. **Exact case sensitivity** across imports/filenames for Linux CI (`git mv` for renames).
- **Rule 102 — `MASTER_DB` Table Prefixing:** Domain-prefix non-shared tables in `MASTER_DB` ONLY (`@Entity('superadmin_saas_invoices')`, Django `db_table`); keep shared tables central (`tenants`/`core_tenants`); `TENANT_DB` tables remain standard un-prefixed.
- **Rule 103 — Retry-Safe Mutation & Idempotency Contract (Supersedes Rule 31):**
  - *Mandatory `Idempotency-Key` (accepts `Idempotency-Key` or `X-Idempotency-Key`):* financial mutations, payment init/capture/refund/wallet, duplicate-prone creation (member/plan), comms (SMS/WhatsApp/Email/Push), bulk batch, offline-queueable mobile writes, outbound external side-effects, `202 Accepted` async triggers. *(Inbound provider webhooks use provider `event.id` deduplication after Rule 45 signature verify.)*
  - *Naturally idempotent:* `PUT`/`PATCH`/`DELETE` setting fixed state w/ zero duplicate side effects may omit header. `GET` NEVER requires it.
  - *8 Server Requirements:* (1) durable PG `idempotency_keys` table (not Redis alone); (2) `UNIQUE(actorId, tenantScope, endpoint, idempotencyKey)`; (3) store request body hash, final status, full final response; (4) repeat matching payload → cached response + `X-Cache: IDEMPOTENCY_HIT`; (5) repeat different payload → **`409 Conflict` `IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`**; (6) Redis `SETNX` TTL lock during first execution; (7) propagate idempotency key to payment providers; (8) `GET` exempt.
- **Rule 104 — Scalable WebSockets:** `@nestjs/platform-socket.io` + `@socket.io/redis-adapter` (or `@nestjs/platform-ws` + Redis adapter / Django Channels Redis layer); strict typed envelope matching `ApiResponse<T>`.
- **Rule 105 — Role-Based Serialization & Masking:** `@Exclude()` / `@Expose({ groups: [UserRole.*] })` using typed `UserRole` enum + serialization interceptor (Django DRF context). Never `delete user.revenue` in services.
- **Rule 106 — Strict Cache Invalidation (`afterCommit`):** `Read → deterministic key → mutation → DB TX → commit → Orchestrator/UnitOfWork afterCommit invalidation → next read`. Repos NEVER invalidate cache pre-commit; TTL alone insufficient.
- **Rule 107 — i18n Co-Located Locales (`en`, `hi` Active):** `{submodule}-locales/{en,hi}/{role}-{submodule}-{errors,messages}.json` (`nestjs-i18n`, build-merged via `scripts/merge-locales.ts`; Django `gettext_lazy` + `django.po`/`LC_MESSAGES`). Active launch languages ONLY: **`en` + `hi`** (do NOT generate future inactive languages like `nl`/`fr`/`de` unless activated). Module-namespaced keys, respect `Accept-Language`, UTF-8 no-BOM, zero hardcoded English in exceptions (throw custom exception w/ `errorCode` + `messageKey`).
- **Rule 108 — Centralized Feature Flags:** `{role}-core-feature-flag.service.ts` evaluated dynamically per tenant (no `if (process.env.ENABLE_...)` business branching).
- **Rule 109 — Multi-Currency Minor-Unit Amounts [P0]:** `INT`/`BIGINT` smallest unit + ISO-4217 `currency`; zero floats/symbols/div-by-100 in backend. **Explicit `_minor` / `Minor` suffix mandatory** (percentages use `*_percent`/`*_bps`). **Single-conversion boundary** (never mix minor & major in same object/expression). Human CSV/Excel/PDF exports label unit (`Amount (INR)`) & convert BigInt-safely (`50000 → 500.00`). **Zero hardcoded price fallbacks** (block missing/`<=0` prices w/ explicit validation error).
- **Rule 110 — Tenant Data Export & Offboarding:** Strictly **Superadmin / top-level Gym Admin** only. `POST /api/v1/superadmin/export-data` → `202 Accepted` → BullMQ/Celery → deeply JOINed/denormalized human-readable CSVs (resolved names, never raw UUID dumps) in `.zip` → private S3 (never local disk) → pre-signed URL / token download (24–48h) + email + `EXPORT.DATA.COMPLETED` WS event. **90-Day Grace & Explicit Retention Hierarchy (distributed job `42`, NEVER blanket delete):** `members`/`staff`/`plans`/`attendances` = soft-delete → hard-delete; `audit_logs` = retained RO → anonymized/pseudonymized; `events_log` (`118`) = retained RO → archive append-only; `ledger_entries` (`119`) = retained RO → archive forever (never delete); tenant DB = rows purged per above, schema +30d then drop; S3 export `.zip` = deleted after 48h.
- **Rule 111 — Persistent WebSockets:** Save to `notifications`/`chats` (`plural_snake_case`) + `events_outbox` atomically in DB TX → relay worker publishes via Redis Pub/Sub → WS blast (never `commit(); socket.emit(...)` alone; never PG `LISTEN/NOTIFY` alone). Offline recovery via REST `GET /api/v1/{role}/notifications|chats`. Soft delete mandatory.
- **Rule 112 — E2E & Selenium Isolation (9 Constraints):** (1) Strict 1:1 4-tier mirror under `backend-e2e/backend-{role}-e2e/` & `backend-selenium/backend-{role}-selenium/`. (2) Files `test-[role]-[submodule]-e2e.py` / `test-[role]-[submodule]-selenium.py` (optional split `test-[role]-[submodule]-[page-or-scenario]-selenium.py`), `pytest.ini` `python_files = test-*.py test_*.py`, Selenium `addopts = --import-mode=prepend`, fresh pytest process per owning sub-module (no sibling dirs in `PYTHONPATH`/`sys.path`), importable helpers `snake_case` (`{role}_{submodule}_{responsibility}.py`). (3) Strict WET (zero role-level `helpers/`/`utils/`). (4) Zero cross-module imports. (5) `_test-forbidden.md` in both role test roots. (6) Self-contained fixtures. (7) Isolated real test DB (no DB mocking). (8) Anti-false-passing assertions. (9) **Selenium locators = `[data-testid='[role]_[submodule]-[component]-[action/state]']` ONLY — zero selector fallbacks.**
- **Rule 112A — Selenium UI Coverage:** 11-level inventory (App → role → domain → sub-module → page/route → section/tab → component → functional element → action → scenario/state → workflow). Trace route interiors + assert action/reload persistence outcomes. Assign one accountable owner for shared/frontend-only UI (`none` backend dep; never invent a backend module for browser tests). Cover controls, full form boundaries/duplicates/double-submit/cancel, all 15 states (8 harness + `LOADING`, `SUCCESS`, `DISABLED`, `DUPLICATE`, `NETWORK_FAILURE`, `RETRY`, `SESSION_EXPIRED`), role/tenant/branch boundaries, responsive viewports (`1440×900`, `768×1024`, `390×844`).
- **Rule 112B — Selenium Execution & Modes:** Schedule role → domain → sub-module → page. Required mode per outcome: `UI_BEHAVIOR` (local UI/mock ok), `CONTROLLED_FAULT` (induced timeout/network/500), `REAL_INTEGRATED` (real FE+BE+isolated test DB for mutations, auth, RBAC, tenant, server filter/sort, journeys — missing runtime never lowers mode!). 12-step run lifecycle. Explicit bounded waits only (**no `time.sleep()`**), teardown in finally, keep failed attempts + retests.
- **Rule 112C — Selenium Ledger & Evidence:** Master tracker = union of owner-local `frontend-coverage-inventory.json` + `selenium-coverage-ledger.json` + `selenium-test-contract.md`. Run bundle: `selenium-test-report/<run-id>/{frontend-coverage-inventory.json, selenium-coverage-ledger.json, execution-summary.json, junit-results.xml, failure-screenshots/, sanitized-browser-logs/, TEST_VERIFICATION_REPORT.md}` (redacted PII/tokens). Metrics over distinct required cases: `Required`, `Executed = passed+failed`, `Outstanding = required-executed`, `Execution coverage = executed/required`, `Executed pass rate = passed/executed`, `Verified coverage = passed/required`.
- **Rule 112D — Cross-Domain Business Workflows:** Product-contract journeys assigned to one initiating owning sub-module (no sibling test imports; browser navigation across domains allowed; `REAL_INTEGRATED`).
- **Rule 113 — Conditional Runtime Verification & Capability-Truth:** Never fabricate test passes, coverage, or CI success (P0 failure). Separate 3 Selenium milestones: *Source readiness*, *Runtime execution* (`DEFERRED_TO_HOST_RUNTIME` w/ prereq & cmd when runtime absent), *Runtime verification complete* (required for production). **5 Exact Artifact Delivery Truth Statuses:** `VERIFIED_DELIVERED_ZIP` (only when disk-verified), `SOURCE_COMPLETE_ARTIFACT_PENDING_HOST_PACKAGING`, `SOURCE_COMPLETE_LOCAL_TREE_VERIFIED`, `PARTIALLY_DELIVERED_BLOCKED`, `FAILED_DELIVERY_ENVIRONMENT_LIMITATION`. Coding-first, cite exact file paths/symbols/constraint names/actual outputs.
- **Rule 114 — Balanced Dashboard APIs:** **3–6 parallel domain-section APIs** (no single Mega API AND no 15–20+ single-card micro-API flood). Group fast same-cadence KPIs; split slow charts/feeds/occupancy. Legacy/contract-required aggregator MUST use `Promise.allSettled` w/ per-section partial data + error markers.
- **Rule 115 — Exhaustive AI-Contextual Docs:** JSDoc/docstring on ALL classes/controllers/services/DTOs/entities/repos/handlers/middleware/guards + `@Column({ comment })` / Django `help_text` + `.env.example` annotations covering **Intent, Edge Cases, Side Effects, AI Notes**. (Excludes `stage-*.md`, `INTEGRATION_GUIDE.md`, locales, seeds, fixtures.)
- **Rule 116 — OpenAPI / MCP-Ready API Design:** 100% strictly typed `@ApiProperty`/`@ApiOperation`/`@ApiResponse` (`drf-spectacular` `@extend_schema`) so MCP servers turn endpoints into LLM tools cleanly.
- **Rule 117 — Universal RAG-Ready Projections:** ALL `GET` endpoints support `?format=rag` → `ResponseInterceptor` detects `@RagResponse()` + `req.query.format === 'rag'` → emits `Content-Type: text/markdown; charset=utf-8` via sub-module local `{submodule}-mappers/[role]-[submodule]-rag.mapper.ts` (zero global helpers, zero root `_rag`). Inherits tenant filter; auto-strips passwords/hashes/cards/secrets/salts/`@Exclude()`. Mutations reject/ignore `?format=rag`.
- **Rule 118 — Immutable Event Analytics & Single Canonical P&L Formula [P0]:** Zero-overwrite: critical lifecycle transitions emit `DOMAIN.ENTITY.ACTION` to Redis Streams + append-only `events_log` (CQRS historical analytics read `events_log`, live widgets may read operational model). Document every KPI/chart metric provenance in `-backend-feature.md`. **Unified P&L Formula Across ALL Roles:** Revenue = all contract settled statuses (e.g., `PAID`, `COMPLETED`, `SETTLED`); Expenses = **`status = 'APPROVED'` ONLY** (`status <> 'REJECTED'` **P0 FORBIDDEN**); Refunds = finalized (`PROCESSED`/`DISBURSED`) subtracted consistently across top-level totals, entity/branch breakdowns, AND every time-series bucket; Payment methods = separate buckets (`CASH`, `UPI`, `CARD`, `BANK` — never `mode <> 'CASH'` lumped).
- **Rule 119 — Double-Entry Financial Ledger & Atomic Side-Effects [P0]:** Immutable `ledger_entries` (`id`, `gym_id`, `journal_id`, `account_id`, `direction: DEBIT|CREDIT`, `amount_minor_units > 0`, `currency` ISO-4217; NO `UPDATE`/`DELETE`; NO `deleted_at`; `total_debits == total_credits` per `journal_id + currency`). Optional cached `balance` updated strictly server-side in same TX/event (never via request payload). **All-Role Ledger Parity:** Every money-moving role writes balanced journals in same TX. **Mandatory Atomic Write Side-Effects:**
  - *Payment/Fee Collection:* payment + balanced journal + cached totals (`total_paid_minor`, `due_minor`, status) + linked order/subscription + FIFO open penalties + payment promise fulfillment/scoring + auto-reactivate balance-suspended account when due=`0`.
  - *Renewal:* **carry forward** prior unpaid due (`previous_due_minor + new_due_minor`, never overwrite) + expire previous `ACTIVE` row before inserting new `ACTIVE` + settle attached fee IDs in same TX.
  - *Installment/Promise:* payment + journal + totals + active sub/order + trust/reliability recompute.
  - *Coupon/Promo (All Roles):* Under `FOR UPDATE`, enforce **ALL 4 predicates**: `status = 'ACTIVE'`, validity vs **tenant business date** (never PG `CURRENT_DATE`), `used_count < max_uses`, scope/applicability (+ not soft-deleted).
  - *Charge/Penalty Actions:* idempotently persist real `PENDING` charge row in same TX (duplicate-guarded per entity+event/date — never UI/flag only).
  - *Bidirectional Reversal/Refund:* guard eligible settled status (`409` duplicate reversal) → `'REVERSED'` → subtract principal + ALL attached fees/penalties from `total_paid_minor` & restore `due_minor` → reopen linked penalties (`PARTIAL` if waiver/credit exists, else `PENDING`, clear payment link/paid_at) → decrement coupon `used_count = GREATEST(0, used_count - 1)` → post reversing balanced `DEBIT`/`CREDIT` journal.
  - *Cross-Role Oversight & Handoffs:* supervisory read-only audit API for lower-role charges/waivers/adjustments; pass real entity IDs end-to-end.
- **Rule 120 — Mobile Client Compatibility:** `X-Client-Platform` (`IOS`|`ANDROID`), `X-Client-Version`, `X-Request-Id` = observability/metadata ONLY (never auth/tenant). Breaking changes need `/api/v2/` or deprecation window. Blocked version returns `426 Upgrade Required` w/ `errorCode: CLIENT.APP.UPGRADE_REQUIRED` (+ min supported version / contracted store URL). Log version without secrets/PII.
- **Rule 121 — Offline Sync & Delta Sync:** Define contract in `-backend-feature.md` (offline writes flag, cursor format/expiry, delta behavior, tombstones, conflict strategy, retry/idempotency, max page size, excluded sensitive data). Return deltas (not full history); soft-deleted camelCase tombstones (`isDeleted: true`, `deletedAt: string`); Rule 103 idempotency; server-controlled revision (`409 SYNC.ENTITY.VERSION_CONFLICT`, never client timestamps); declare one strategy (`server-wins` | `client-wins` | `last-write-wins with versioning` | `merge-by-field` | `manual-resolution-required`); cursor pagination for large feeds/sync.
- **Rule 122 — Mobile Upload & Download Resilience:** Pre-authorized resumable S3 signed URLs (short-lived e.g. 15m, single actor/object); separate idempotent metadata create + upload completion; verify MIME, size, checksum, ownership, tenant; explicit states `PENDING_UPLOAD` | `PROCESSING` | `READY` | `FAILED`; UUID keys (never original filename); typed processing failure `errorCode`.
- **Rule 123 — Push Device Registration:** Bind push token to authenticated user, tenant scope, platform, app version, `deviceSessionId`, `updatedAt`. Idempotent re-register; auto-deactivate invalid/expired/provider-rejected tokens AND on logout/session revocation; zero sensitive health/payment/identity data on lock-screen payload (fetch via authenticated API).
- **Rule 124 — Mobile Time, Currency & Locale:** UTC timestamps in DB, tenant IANA `businessTimezone` for attendance/expiry/billing/cutoff/cron calcs (never device TZ), date-only `YYYY-MM-DD`, integer minor units + ISO-4217 (do NOT assume all currencies have 2 decimals — client formats).

---

## H. Minimum Evidence Standard, 14-Gate Release Matrix & `AI_REPAIR_SCOPE.md`

### Minimum Evidence Standard (Required Before Marking `COMPLIANT`)
- **Structural:** folder/module tree, import graph, module registration/wiring.
- **API contract:** route, request DTO, response DTO, serializer, error contract, tests.
- **Authorization:** auth guard, policy/decorator, tenant/resource scope, negative-access tests.
- **Database:** entity/schema, migration, constraints, indexes, repository/query evidence.
- **Async/event:** TX ordering, outbox/event persistence, consumer/job, retry/idempotency tests.
- **Cache:** key format, `afterCommit` invalidation order, tenant isolation, tests.
- **Documentation:** required doc at exact path, current & accurate.
- **Deployment/config:** supplied config, registration, env var evidence.
- **Multi-tenancy:** JWT `gymId`/`branchId`, filter in every query, cross-tenant negative tests.
- **Naming:** actual file paths & class names matched to `0H` table.
- **Seed:** file exists, idempotent, wrapped in transaction.
- **Selenium source (`112`, `112A–112D`):** source-backed inventory, isolated paths, case-to-assertion mappings, required modes/matrix, justified exclusions & gaps.
- **Selenium runtime (`112B–112D`, `113`):** invocation + JUnit linked to case IDs, sanitized failure evidence & retests, reconciliation metrics, integrated workflow results (or prereq + host cmd when deferred).

### Conditional Applicability Template & Unavailable Infrastructure Rule
- Conditional rules (`45` webhooks, `103` non-naturally-idempotent mutations, `104` WS, `106` caching, `121` offline sync) require explicit `NOT_APPLICABLE — [justification] — [source evidence]` when inactive. Unconditional wherever endpoints exist: `0G` tenant isolation, `28` envelope, `117` `?format=rag`.
- **Missing Host Monolith Infra:** Mark `OUTSIDE_SUPPLIED_SCOPE` (`Host monolith responsibility`), NOT `BLOCKED_BY_SUPPLIED_SCOPE` or blocker; never stall or ask user for host root slices; mark feature side `COMPLIANT` if its own contract side is correct.
- **V1 Versioning:** `1.2.2` (`2026-12-12`; `1.2.0`–`1.2.2` adopted Selenium `112A–112D`, `Gate 14` 3-assessment split, autonomous handoff); core invariants `IMMEDIATE_ALL_MODULES`, Selenium amendment `NEW_MODULES_AND_NEXT_AUDIT`.

### 14-Gate Release Freeze & Autonomous Sub-Module Matrix (`14/14 PASS`)
1. **Universal 4-Tier Hierarchy:** `backend-{role}/{role}-modules/{role}-{domain}/{submodule}/`; pure aggregator root.
2. **Business Depth = 1:** Zero sub-submodules (exempt: `-tests/{unit,fixtures,harness,integration}/`, `-locales/{lang}/`, `-seeds/`, `-migrations/`, `contracts/`).
3. **Sibling Isolation Firewall:** Zero `import '../sibling'`, zero domain `common/`/`shared/`.
4. **WET vs DRY Governance:** Local business DTOs/services/repos/mappers/fixtures; DRY core infra.
5. **Dual-Layer Multi-Tenancy:** `TenantContext` routing + AST `gymId` (+ `branchId`) predicate (`MASTER_GLOBAL`/`PLATFORM_SCOPED` exempt); compact JWT sole tenant source.
6. **Discriminated Union Envelope:** `ApiResponse<T>` w/ `requestId`, `success`, `message`, typed `data`, failure `error`+`errorCode`+`statusCode`.
7. **HTTP Status Enum Law:** `HttpStatus.*` / `HTTPStatus.*` everywhere in TS/Python source.
8. **Standalone Harness & Seeder:** `[submodule].seed.ts` + `[submodule].harness.ts` on `pg-mem` or mocked `@nestjs/testing` `DataSource`.
9. **8-State Mock Catalog:** `ACTIVE`, `EMPTY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVER_500`, `TIMEOUT`.
10. **Ambient Stubs & Manifest:** `contracts/core-contracts.stub.ts` (1:1 w/ host `src/core/*`) + `required-core-contracts.json` (`≤ 7` core slots).
11. **Production Safety Guards:** `Idempotency-Key`, pessimistic locks + `0`-row `404` vs `409`, idempotent permission sync, zero hardcoded secrets.
12. **Doc Trio Freshness:** `-backend-feature.md` (all 22 sections), `-backend-forbidden.md`, `-backend-contract.md`, `AI_REPAIR_SCOPE.md`.
13. **Local RAG Self-Containment:** `?format=rag` via local `{submodule}-mappers/[role]-[submodule]-rag.mapper.ts` (zero global helpers).
14. **Automated CI Portability & Web Release Gate:** Standalone `tsc --noEmit` w/ stubs + `90` Gates 5–7 (`sql-parity`, `route-parity`, UTF-8/mojibake). For web-backed sub-modules declare assessment purpose separately: *Backend source readiness* | *Browser automation source readiness* | *Integrated runtime readiness / production release* (source-only 14/14 CANNOT authorize prod release).

### `AI_REPAIR_SCOPE.md` Mandatory Sections (At Sub-Module Root)
1. **Allowed Writable Scope:** `[submodule-name]/**` ONLY.
2. **Consumed Core Contracts (`≤ 7`):** Matching `contracts/required-core-contracts.json`.
3. **Host Verification Commands (`Rule 113`):** `npm test`, `npm run type-check`/`tsc --noEmit`, 8-state mock catalog; for web-backed sub-modules add Rule 19 handoff format/path/digest/revisions + separate readiness claims + per-owner pytest commands (`python -m pytest -c "{selenium-config-path}" --collect-only -q "{selenium-suite-path}"` & `--junitxml="{owner-variant-report-path}/junit-results.xml"`).

[END — BACKEND]
