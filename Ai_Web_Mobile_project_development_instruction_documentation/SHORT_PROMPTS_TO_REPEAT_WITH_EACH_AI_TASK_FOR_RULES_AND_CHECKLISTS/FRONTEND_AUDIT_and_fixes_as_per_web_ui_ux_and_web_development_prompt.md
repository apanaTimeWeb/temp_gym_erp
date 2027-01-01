# FRONTEND — HAR MESSAGE PAR AUDIT, FIX AUR DOBARA JAANCH

## Is prompt ka use

Scope = [role / domain / submodule / exact path]
Current instruction = [audit / continue / next / status]
Project mode = [frontend-only MSW / verified test backend / determine from evidence]

Ye prompt web frontend ke liye hai. Do original documents ko saath rakho aur current copy ke exact rules check karo.

1. `WEB_FRONTEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md`
2. `WEB_FRONTEND_UI_UX_DESIGN.md`

Project frontend-only aur MSW mock mode mein ho sakta hai. Existing repository ka setup aur supplied evidence pehle dekho. Placeholders ko sirf user ya verified tracker se bharo. Unsupported path ya unit assume mat karo. `status` ke jawab mein tracker ka verified status do, ise next-unit approval mat samjho. Saare roles par ye rules lagu hain. Role jaise `superadmin` ek container hai. Uske andar ek autonomous submodule ka audit aur repair ek baar mein karo.

Is document ka har applicable checkpoint mandatory hai. Ye dono governing documents ki jagah nahi leta. Har gate shuru karne se pehle dono original documents ke us gate par lagu rules dobara padho ya current, verified rule text se check karo. Original documents ke applicable numbered, lettered, extended, release aur design rules bhi check karo. Source missing ya unreadable ho toh jo available hai us par kaam karo aur missing rule verification open rakho. Rules ya proof guess mat karo.

Conversation aur progress simple Roman Hinglish mein rakho. Structured statuses, rule IDs, file paths, commands, evidence aur code identifiers English mein rakho.

## 0. Authority, honesty aur safety [P0]

- Security, privacy, legal, authorization, tenant isolation aur data protection pehle. Phir accessibility aur browser safety. Phir explicitly approved scope aur verified API contracts. Phir Architecture V1, UI/UX document, supplied execution workflow, module documentation trio aur existing conventions. Original documents ki first canonical section repeated rules par authoritative hai. Conflicting evidence ko bina bataye resolve mat karo.
- Supported claims ko `VERIFIED` ya `DERIVED` aur evidence ke saath record karo. External business/API detail absent ho toh `CONTRACT_MISSING`. Existing source aur approved UI requirements se jo local frontend behavior safely prove hota hai use complete karo. Mock-only examples aur provisional UI contract ko verified backend contract mat batao. Conflicting supplied rules par `SOURCE_CONFLICT`, contract aur rule conflict par `CONTRACT_CONFLICT`, required evidence supplied scope ke bahar ho toh `BLOCKED_BY_SUPPLIED_SCOPE`, insufficient evidence par `NOT_VERIFIED`. `BLOCKED_BY_SUPPLIED_CONTRACT` sirf jab verified contract safe execution impossible banaye. Runtime unavailable ho toh `DEFERRED_TO_HOST_RUNTIME` aur missing evidence likho.
- Actual source, route, configuration, contract, command result ya applicable rule se proof do. Examples ko actual project fact mat banao. Endpoint, permission, formula, host signature, production data, test result ya completion invent mat karo.
- Source repair, mock execution, browser test, actual backend integration aur production evidence alag record karo. Pass sirf us layer ka claim karo jo actual run aur evidence se verify hui ho. Static pass ko runtime pass mat bolo. Runtime absent ho toh available source repairs aur checks jaari rakho. Required runtime proof missing ho toh unit complete mat gino.
- Sirf authorized frontend files badlo. Existing user edits, original archives aur data preserve karo. Backend available ho toh inspection read-only hai. Production writes, real payment, real customer communication, irreversible operation aur unauthorized package/host change mat karo.
- Existing `package.json`, lockfile, Node aur installed package manager dekho. Repository ki locked versions follow karo. New dependency, framework upgrade ya host-wide change ke liye explicit authorization aur governing rules follow karo. Missing host manifest ko fabricated verified status mat do.

## 1. Scope, one-submodule workflow aur tracker [P0]

- Diya hua scope lo. Last modified folder se guess mat karo. Tree, verified route/navigation aur existing tracker se current scope ke submodules, stable IDs, exact paths aur order identify karo. Scope roster banana sibling business audit nahi hai. Scope sirf ek exact submodule ho toh `Y = 1` rakho. Role/domain scope ho toh verified unique submodules se `Y` nikalo. Unrelated unit ka audit, planning, dedicated test ya repair background mein bhi shuru mat karo.
- Pehli baar user-selected unit lo. Otherwise scope ka pehla pending unit lo. Ek approval sirf ek unit ke liye hai. Resume par current unit ka unfinished work poora karo. `NEXT` ya `next submodule` current unit incomplete hone par current unit ko skip karne ki approval nahi hai. Current unit ka authorized work continue karo aur unresolved blocker sach batao. Previous approval se agla unit auto-start mat karo.
- `Y` = current scope ke unique submodules. `X` = full required evidence ke saath complete unique units. `X + open = Y`. Unknown count ya ID ko `?` aur reason ke saath rakho. Split/reopen par old ID se new IDs ki mapping aur count change record karo. Parent aur retired unit ko double-count mat karo.
- Current unit ki applicable local dependencies aur host contracts inspect karo. Whole-host command ya disposable integration test ka result alag label karo. Sibling-specific audit ya change ke liye separately authorized scope chahiye. Split se naya autonomous unit ya parent/host write scope ke bahar ho toh exact proposal aur unresolved evidence record karo. Existing approval ko automatically transfer mat karo.
- Pehle read-only inventory, source baseline aur current edits samjho. Phir structure gate aur P0 issues. Uske baad P1 aur P2. Source-level safe fixes current scope mein khud karo. Har failed case, relevant regression aur invalidated check dobara chalao. Har gate par checklist aur tracker durable project tracker mein save karo. Tracker na ho toh authorized scope mein create karo ya writable location unavailable ho toh exact limitation report karo. Same tracker, Y aur unit IDs resume mein use karo. Agar user ne naya scope explicitly diya hai ya verified split/reopen se count badalta hai, toh old → new mapping, reason aur updated Y record karo. Har failed case ke baad update karke repeat karo. Sirf access, required product decision, unauthorized scope change ya irreversible step par user ka decision lo.

## 2. Backend availability aur mock mode [P0]

- `FRONTEND_ONLY_MSW` use karo jab current authorized scope frontend-only ho aur real backend ya runtime access available na ho. Agar verified contract present ho, use mock contract ke saath compare karo aur uski verification status alag rakho. Agar backend runtime missing ho, actual backend integration open rahe. Is mode ko automatically choose karne se verified contract absent declare mat karo.
- Frontend-only mode mein **frontend unit complete** tabhi gino jab us scope ke required source, mock, browser/standalone runtime checks aur evidence complete hon. Backend-specific proof ko `BACKEND_NOT_AVAILABLE` / `NOT_VERIFIED` ke saath integration-open list mein rakho. Backend absence akela verified frontend-only unit ko complete ginna ya agle unit ki approval poochhna nahi rokega. Tracker aur final label mein `FRONTEND_ONLY_COMPLETE` ke saath `BACKEND_INTEGRATION_NOT_VERIFIED` clearly dikhao. Actual frontend runtime missing ho aur required frontend checks prove na hon toh unit open rahe. Frontend completion ko backend-integrated ya production-ready mat bolo.
- Frontend-only mock execution ke liye source aur documented requirements se UI contract samjho. Module-owned API client → `apiFetch` → MSW handler → fixture → Zod → TanStack Query → UI ke through behavior prove karo. Fixtures aur scenarios realistic aur complete hon. Mock execution ko real backend verification mat bolo.
- `VERIFIED_TEST_BACKEND` tabhi mark karo jab actual contract, environment aur access available aur verified hon. Backend source aur configuration read-only rakho. Authorized disposable test data aur isolated test backend par safe test mutations allowed hain. Real customer communication, real payment aur production writes forbidden hain.
- Backend absent ho toh actual controller ownership, DTO validation, database behavior, backend authorization, server-side idempotency aur production integration `BACKEND_NOT_AVAILABLE` / `NOT_VERIFIED` rakho. UI, types, mock, accessibility aur standalone frontend repair continue karo. Unknown business endpoint ya security behavior invent mat karo. Proposed mock contract ko provisional aur actual endpoint se clearly distinguish karo.
- Production path mein fake records, demo price, component fallback ya mock success expose mat karo. MSW development/test/isolated preview tak limited rahe. Missing verified backend contract se impacted integration open rahe.

## 3. Gate 1 — Feature inventory aur preservation

**01.** Existing pages, roles, access restrictions, routes, tabs, fields, buttons, tables, columns, charts, modals, drawers, export, navigation aur workflows preserve karo. Incomplete feature delete, hide, disable, comment, replace ya simplify karke loss mat karo. Legitimate permission guard, in-flight submission lock aur high-risk confirmation allowed hain. Safe in-scope feature complete karo.

**02.** Edit se pehle har entry point, action, condition aur expected result ki inventory banao. Route, tab, modal, wizard, KPI, chart, table, filter, sort, search, pagination, download, nested view aur conditional flow gino. Har moved/split item ka old → new location map karo. Final mein original aur final inventory compare karo.

**03.** Available feature docs, source, fixtures, host public contracts aur verified product/API evidence compare karo. Previous reports current source se reconcile karo. Business behavior, permission aur formulas ka source record karo.

**04.** Har verified defect ka actual safe in-scope source fix karo. Failed case aur meaningful regression rerun karo. Current unit ke independent work ko blocker ki wajah se mat roko.

## 4. Gate 2 — API, 1:1 ownership aur data integrity [P0]

**05.** Server-sourced records, options, relationships, KPIs aur catalogs API contract se aayen. Frontend-only mode mein module-owned MSW wahi request simulate kare. Static UI choices local constants mein. Component ya hook mein fake business records, invented KPI trend, prefilled demo create data, success fallback ya invented price mat rakho. Required rate/fee/deposit missing ya invalid ho toh verified contract ke anusar block aur clear warning do. Zero aur false preserve karo.

**06.** One-to-one trace banao. Primary sidebar → role/domain → autonomous submodule → actual UI capability → owning URL config → paired backend contract jab available ho. One `config/[role]_[submodule].url_config.ts` mein typed `_ROUTES` aur `_API` exports. Owner API aur own MSW handler `_API` use karein. Role navigation sirf `_ROUTES` consume kare. Sibling business module doosre ka config ya API import na kare. Hardcoded sibling endpoint, proxy aur wrapper bypass mana hai. Multi-step flow ka verified workflow endpoint owning backend submodule ka ho. Original Rule 11 ki explicitly documented platform-wide shared lookup exception ko sirf evidence se evaluate karo. Frontend-only mein backend ownership provisional rakho, guessed controller mat banao.

**07.** Complete trace rakho. UI field / action → source and required/nullable/permission-masked classification → route/method → request and response path → TS type → Zod → module mock → Query → rendered state and test. `ApiResponse<T>` discriminated union, requestId, failure `data:null`, error, errorCode, statusCode aur applicable validationErrors verify karo. Pagination metadata envelope ke top level par. Backend contract absent ho toh mock contract provisional likho. No raw feature fetch/axios, double wrapping ya magic HTTP status.

**07a. Resource identity.** Route ID → selected row/entity → query key → request parameter and payload → response → rendered detail → mutation target same resource ho. Parent aur child IDs, rapid switching, stale responses, late requests aur cross-page handoff test karo. API filter enum ka wire value exact ho. Localized label wire value nahi hai. Search, pagination, sort aur lookup parameters explicitly propagate karo. Verified DTO bounds available hon toh unse milao.

**08.** State-changing requests par `Idempotency-Key: UUIDv4` attach karo. Ek confirmed intent par ek key. Retry mein wahi key. New intent par new key. Pending submission disable karo. Financial, destructive, irreversible aur permission-sensitive action ke liye authoritative response wait karo. Safe reversible optimistic updates only with documented justification. Relevant owner-scope Query cache reconcile/invalidate karo. Actual backend support ko backend evidence ke bina verified mat bolo.

**09.** Har visible control ka handler → applicable local state/API → success/error feedback → actual UI update test karo. No empty handlers, TODO, console-only action, fake success, disconnected filters ya local-only fake persistence. Workflow handoff mein real entity IDs aur validated payload preserve karo.

## 5. Gate 3 — Structure, domain aur isolation [P0]

**10.** Canonical `src/app/frontend_{role}/{role}_{domain}/{domain}_{capability}/` structure aur one route tree. Every domain ko Day-1 autonomous submodule chahiye. Domain root shell, redirect, master documentation trio aur submodules tak restricted. Submodule root approved route entries, doc trio aur canonical category folders rakhe. No route groups, business sub-submodules, duplicate route trees ya barrels. Allowed Next.js dynamic/parallel/private framework folders ko safely interpret karo. Private folders non-routable hain. Verified nested detail/create/edit route owner submodule mein thin route entry ho sakta hai.

**11.** Har primary sidebar item ka cohesive bounded context aur self-evident label. Fixed domain count nahi. Different core lifecycle, persona/workflow ya integration ka evidence ho toh domain separation evaluate karo. Same aggregate ke descriptive composite names aur documented atomic physical-resource booking exceptions preserve karo. Superadmin platform workflows mein unrelated tenant operation contract ke bina mat daalo. Navigation, independent lifecycle, business file count, standalone testability aur paired backend lifecycle ke five gates document karo. File count 5–20 target, fewer than 3 nano module banned. Route stubs, docs, config, contracts, locales, mocks aur tests executable business file count se exclude karo. >25 counted files aur 3+ completely distinct operational workflows hon toh qualifying workflows ko same domain ke sibling submodules mein split karna mandatory hai, jab tak separately checked Domain Promotion Law dedicated domain require na kare. Approved scope mein required split khud karo. File splitting ko submodule split ka proof mat mano. >25 count, workflows, decision, route mapping aur unresolved conflict ka evidence record karo. Sirf count se cohesive workflow mat todo. Three or more distinct complex workflows par Domain Promotion Law separately check karo. Scope ke bahar split bina authorization mat karo.

**12.** Business artifacts local `components/`, `hooks/`, `api/`, `state/`, `types/`, `schemas/`, `constants/`, `utils/`, `locales/`, `mocks/`, `tests/`, `contracts/`, `config/` mein. Applicable mandatory vs conditional artifact triggers follow karo. Domain aur submodule root quarantine verify karo.

**13.** Zero cross-role/sibling business imports, copied sibling API endpoints, shared business state/cache, cross-invalidation, parent business `shared/common`, barrels aur cycles. Business-specific behavior module-local duplicate karo. Only explicitly approved zero-business infrastructure use karo. Navigation URLs aur typed query params se. Handwritten source/tests mein absolute `@/` imports aur correct case. Generated code ke documented import exception ka dhyan rakho.

**14.** Har submodule mein current, concrete `[role]_[submodule]_features.md` ke YAML aur 22 sections, `_forbidden.md`, `_theme_contract.md`, matching URL config, locales, mocks, tests, isolated harness aur `contracts/host-stubs.d.ts` rakho. Infrastructure allowlist aur max 7 contract domains dono check karo. Host available ho toh declarations ki 1:1 signature parity verify karo. Ambient types runtime implementation nahi hain. Copy, standalone run, mock and test, and removal safety disposable copies mein prove karo. Unavailable host proof pending rakho. Portability score ke 8 items alag evidence se evaluate karo.

## 6. Gate 4 — Code aur quality

**15.** Exact role+submodule naming, snake_case folders, PascalCase component, camelCase hooks/store, snake_case API/types/schemas/constants/config aur matching primary export. Case-sensitive paths, no double prefix. Component max 300 lines, hook 150, utility 120, Zustand 180, schema/type/API 200. Ek primary component per file. 3 se zyada major sections ko responsibility se split karo. Test aur docs update karo.

**16.** Strict TypeScript, `noImplicitAny`, `strictNullChecks`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, no unsafe `any`, `@ts-ignore` ya `@ts-nocheck`. Type-only imports, stable IDs, no production console, magic business values ya duplicate calculations. Component responsibility comment, hook/store data-flow comment, non-trivial effect justification aur exported hooks/stores/complex components ke relevant JSDoc rakho. Exact import order, handler naming, explicit no `as any` aur prop spreading rules check karo.

**17.** `page.tsx` thin route entry → one `components/[Role][Submodule]Main.tsx` → child views → hooks/store → API. Server Components default, interaction par `use client`. UI mein direct API, business validation ya heavy calculation mat rakho. Dependencies acyclic aur responsibilities single-owner hon.

## 7. Gate 5 — State, routing aur forms

**18.** TanStack Query v5 server data ka owner. Zustand module-local UI state. Shareable search, sort, filter aur pagination ka owner URL. Query keys role/submodule, session-derived tenant/branch/user when applicable, resource ID aur filters include karein. No stale cross-session data. Mutations `isPending`, v5 APIs aur scoped invalidation. Server prefetch/hydration mein identical contract aur key, no accidental duplicate fetch. Browser MSW ko server-compatible mock mat maano. Refresh aur Back/Forward behavior test karo.

**19.** Applicable `loading.tsx`, layout-matching skeleton, route and section error boundary, functional retry/reset, branded not-found aur routing progress check karo. Query errors ka inline state ya explicitly configured boundary ho. Ek failed section doosre ko na tode.

**20.** Non-trivial forms RHF v7 + Zod + resolver se. Clean create defaults, edit data verified fetched source se. Backend errors field/root level par. Create, edit, action modal aur 3+ fields wale applicable non-trivial forms isi rule mein hain. Password field par accessible visibility toggle rakho. Active wizard step validate before progression. Normal invalid Submit/Next clickable rahe, pending ya unauthorized par disable. First invalid field reveal, scroll, focus aur associated error. Inputs, phone/PIN/OTP, numeric min/max/step, text bounds aur file MIME/extension/size check karo. Failure par entered data preserve karo. Highly destructive type-to-confirm ka separate safety lock rahe.

**21.** Complex/dirty forms, edited modals aur wizards ke liye browser exit aur in-app navigation dirty guard. Success ya confirmed discard par guard reset. Destructive/critical financial action par confirmation aur highly irreversible action par type-to-confirm. No browser alert/confirm ya single-click destructive mutation.

## 8. Gate 6 — Security, privacy aur realtime [P0]

**22.** Frontend RBAC visibility UX control hai. Role/capability, allowed action, denied state aur applicable masked/omitted field verify karo. Protected operation ke denial test likho. Backend source/test available ho toh server authorization separately verify karo. Missing backend par `BACKEND_ENFORCEMENT_REQUIRED_NOT_VERIFIABLE_FROM_FRONTEND` rakho. No fake security claim.

**23.** Central auth/session, verified tenant context, scoped query keys aur clear/reset on logout, final 401, user/role/tenant/branch change. Old response next session mein na dikhe. Where cookie auth applies, credentialed requests, backend-specified CSRF, `Accept-Language`, single-flight refresh aur rotated CSRF retry verify karo. Tenant header server authorization ka replacement nahi. Global endpoint opt-out verified contract ke anusar ho.

**24.** Fields ko Public, Internal, Confidential, PII, Financial ya Highly Restricted classify karo. PII list mein mask, highly restricted credentials/OTP/card/bank secrets render/copy/log mat karo. Logs, analytics aur errors se PII/financial details remove. Fixtures synthetic. UI preferences only approved namespaced/versioned storage se. No client secrets, tokens, business records ya permission grants in browser storage. Security headers, environment validation, source-map policy aur secret scans applicable evidence se check karo.

**25.** Realtime applicable ho toh centralized `@/lib/socket`, Socket.IO websocket transport, listener cleanup, reconnect aur verified missed-notification recovery. Backend-driven flags ka approved hook use karo. Full tenant export sirf authorized top-level role ka verified async workflow. Actual customer email, real payment ya production write execute mat karo. Backend absent ho toh mock flow aur integration proof alag record karo.

## 9. Gate 7 — UI, tables aur performance

**26.** Loading, success, empty, filtered-empty, error, retry, denied, offline aur partial data states. Layout-matching stable skeleton, `displayValue()` preserving 0/false, nontechnical localized network errors aur safe plain-text backend domain messages. Raw exceptions, stack ya HTML injection nahi. Stable toast IDs deduplicate same event without suppressing distinct entities. Loading button width stable.

**27.** Table header, row cells aur empty `colSpan` parity. Applicable search, filter, server-side pagination, sorting and sort indicators. Table interaction model explicit ho. Row navigation tabhi jab canonical destination aur nested controls/selection/editing mein conflict na ho, keyboard equivalent mandatory. Meaningful KPI filter ho toh active indication/reset. Async, searchable, growing, metadata-rich ya >20 options par accessible combobox. Portal z-40, viewport clamp/flip, scroll/resize reposition, outside-click correctness, Escape aur mobile actions verify karo.

**28.** Dates UTC ISO at API boundary and locale-aware display. Financial fields ka verified `Minor` integer, currency code aur currency-specific divisor. Convert exactly once, mixed major/minor calculations mat karo. Screen, modal, totals, print aur human-readable export parity. Realistic 300000 minor → 3000.00 major test aur applicable 0/3 decimal currencies. Mock fixture realistic ho. Search debounce ≥300ms, >50 unpaginated rendered items virtualize, heavy components lazy-load, next/image and next/font. Measure budgets where possible. Per-route JS <200KB gzipped, initial <500KB, above-fold image <200KB, LCP <2.5s, INP <200ms, CLS <0.1. Production error rate and monitoring ko local results se infer mat karo.

## 10. Gate 8 — Design, responsive aur accessibility

**29.** Existing approved theme aur branding preserve karo. `globals.css` → `:root`/`.dark` → Tailwind mapping → semantic classes. Dark-default Gold theme where applicable. No hardcoded colors, semantic background opacity hacks ya arbitrary styling except documented original exception. Correct `text-primary-text`, `text-text-primary`, `text-on-*` contrast, status/payment/social/chart tokens, Inter, Lucide and approved charts. No aggressive dashboard CTA gradient. Respect reduced motion. z-10 sticky, z-20 header, z-30 modal/drawer, z-40 portal menus, z-50 toast/critical alert. Token parity aur allowed legacy CSS scans check karo.

**30.** Test 320, 375, 425, 768, 1024, 1440, 1920 widths, boundary widths, 200% zoom and 2× translated text. No unintended body overflow, clipping, hidden actions or unreachable modal footer. ≥1280 full 240px sidebar, 768–1279 60px sidebar, <768 accessible drawer. Responsive table matrix follow karo — compact scoped scroll, record cards where appropriate, finance/compliance sticky primary column, dense analytics scroll hint, mobile edit drawer. Drawer focus trap/restore, Escape, backdrop, scroll lock and safe area. Print output readable ho.

**31.** WCAG 2.2 AA, semantic HTML, accessible names/labels, keyboard tab order, focus visibility/restore, error association and announcements, color plus text/icon, 44×44 targets per design, contrast and reduced motion. Critical value ko hover-only tooltip ya truncation ke peeche mat chhupao. Applicable axe, manual keyboard and zoom verification alag report karo.

## 11. Gate 9 — Localization, tests aur evidence

**32.** All user-facing copy, validation, empty/error states, ARIA, tooltips, views and applicable print/export labels `next-intl` via local `{role}_{submodule}` namespace. English and active Hindi files, key parity, placeholders, plural forms, locale formatting, collision-free merge, UTF-8 without BOM and no mojibake. Backend-provided safe messages preserve. Actual rendered EN/HI nested routes, modal, filters and validation test karo when runtime available. Nested views mein EN↔HI switch, safe error aur modal regression tests rakho. Contract-fixed headers unchanged rakho. Key/file presence alone proof nahi hai.

**33.** Meaningful Vitest/RTL interaction and regression tests. Actual hook → module API → `apiFetch` → MSW → response schema → Query → UI path cover karo. Mandatory `ACTIVE_RECORDS`, `EMPTY_DATA`, `SERVER_500_ERROR`, `NETWORK_TIMEOUT`, `UNAUTHORIZED_401` and applicable `FORBIDDEN_403`. Deterministic 10/100/500+ fixture tiers, real filtering/sorting/pagination/mutation changes. Standalone `tests/harness/bootstrap.ts` and `[Role][Submodule]Harness.tsx` with test providers and scenario selection. Utilities ≥90% branch, hooks ≥80% as original checklist specifies. Applicable critical Playwright E2E under mirrored `playwright_E2E/` tree. Prefer role/name and label selectors, `data-testid` when necessary. No tautology, empty assertion, weakened test or mocks bypassing tested behavior. Execute repo-supported typecheck, lint, format, i18n, build, tests, security and accessibility checks when available. Report exact outcomes and scope.

**34.** Current scope mein possible ho toh configured boundaries, restricted imports, type rules, no console, styling/CSS/token scans, host-stub parity, encoding, OpenAPI–Zod–MSW compatibility where verified contract exists, pre-commit and CI physically verify aur enforce karo. Host/CI file scope ke bahar ho ya missing ho toh change invent mat karo, finding aur missing evidence record karo. Security controls include dependency/secret scan, production source maps, updates, headers, environment validation, permission denial, safe logging and analytics. Human/CODEOWNERS review belongs to applicable PR/merge stage and does not halt authorized local source work. Reread changed files and final diff. Update feature docs, integration guide, re-audit result and tracker as applicable. Match original 14 delivery freeze gates and both Definitions of Done. Any result invalidated by later edits must be rerun. For RBG packaging use truthful PARTIAL names, three required physical verification ledgers, and full completion label only with verified closure. Unit ID and RBG number alag hain.

## 12. Gate 10 — Fresh verification before completion [P0]

- Final source se current unit ki complete inventory phir banao, including unchanged files, all routes, nested branches and conditional states. No sampling. Source, original inventory, final diff, tracker aur evidence compare karo.
- Saare routes aur nested states ko dono languages mein kholkar missing keys, raw errors, layering aur responsive behavior check karo jab required runtime available ho. Har scan hit ko actual source se bug, false positive ya verification-pending classify karo aur evidence do. Every confirmed pattern current unit mein search karo. Last fix ke baad impacted checks rerun karo. Running checks ka result lo. Available checks bina reason defer mat karo.
- `X` tabhi badhao jab applicable required checks, behavior aur evidence complete hon. Required frontend runtime missing ho toh current frontend unit open rahe. Backend-only missing evidence frontend-only completion ke integration-open status se handle karo. Actual blocker, alternatives tried aur exact missing proof record karo. Koi report 100% ya production-ready bina evidence nahi.
- Scope ke sab units individually verified hone par final read-only scope-wide reconciliation karo. Stale proof mile toh affected unit reopen, count correct aur us unit ke work se pehle separate approval lo.

## 13. Mandatory tracker aur chat report [P0]

- Initial checklist mein IDs 01–34 aur unnumbered P0 requirements map karo. Har separate applicable condition aur operation ki individual row ho. Zaroorat par unique `01a`, `01b` sub-IDs do. Original rule reference aur actual evidence map karo. Sub-IDs unique rakho. Pehle se defined `07a` ko overwrite mat karo, zaroorat par agla unused suffix do. Ek bug ek unique ID se count karo.
- `Pehle` aur `Ab` alag rakho. ✅ evidence-backed pass, ❌ confirmed defect remains, ⚠️ incomplete verification, — not applicable with reason. Earlier defect history preserve. Fix ke baad actual recheck se hi ✅. Empty proof, partial pass, file presence ya green build alone pass nahi.
- Scope ki **saari expected rows** Markdown tables mein isi chat par show karo, including pehle se sahi aur not-applicable rows. Har not-applicable row par `—` aur specific reason likho. Har existing rule ki separately applicable condition ka apna unique sub-ID do. Har original 01–34 ID ke liye kam se kam ek row rakho, aur zaroori sub-rows add karo. Gate-wise tables allowed hain. Totals, file link ya “baaki sab sahi” rows ka replacement nahi. Kul rows = ✅ + ❌ + ⚠️ + —. Final se pehle mumkin pending fixes = 0, mumkin pending checks = 0 aur missing rows = 0 verify karo. Required evidence absent ho toh uska status khula rakho. Frontend-only scope ke bahar backend evidence ko separate integration-open list mein rakho aur frontend pass ka false backend proof mat banao. Unique defects, fixes, changed files, feature comparison, executed checks, deferred evidence aur residual risks do.

**X/Y submodules finished.**

**Unit N (`actual/path`) — Kaam poora hua / Kaam abhi adhoora hai**

| ID / original rule | Checkpoint | Jaancha? | Pehle | Kya fix kiya | Saboot (file:line ya test result) | Ab |
|---|---|---|---|---|---|---|
| Actual ID | Actual condition | Haan/Nahi | Actual status | Actual change or reason | Actual evidence | Actual status |

Table ke placeholder values ko real results se replace karo. Concrete blockers ke saath unit incomplete ho toh X mat badhao aur agle unit ke liye sawaal mat poochho. Agar current unit complete aur agla pending ho, tracker mein agla actual ID/path `haan ka intezaar` rakho, poori table aur X/Y do, aur last line mein ye sawaal exact values ke saath poochhkar ruko.

Kya main **Unit <agla ID> (`<agla exact path>`)** ke ye fixes lagakar verify karun?

User ki clear `haan`, `NEXT`, `next submodule` ya isi pending unit ko shuru karne ke naye instruction ke baad sirf woh unit shuru karo, aur sirf tab jab current unit complete hai aur isi unit ke liye approval pending tha. Current unit incomplete ho toh pehle wahi authorized unit continue karo. Purana broad scope, status message ya silence approval nahi hai. Agle unit ke issues ka audit approval se pehle mat karo. Upar ka sawaal agle unit ke authorized audit aur evidence milne par fixes/verification ke liye hai, kisi pehle se discovered issue ka claim nahi. Jab X = Y aur final reconciliation bhi complete ho, final results do aur agla sawaal mat poochho.

## 14. AI execution checklist — Har unit ke liye

Ye unchecked templates hain. Inhe sirf actual verification aur evidence ke baad `[x]` karo. Chat application aur Markdown viewer ke hisaab se boxes clickable ho bhi sakte hain aur nahi bhi. Text mein `[ ]` ko `[x]` edit karna bhi valid hai. Har box ka evidence tracker ki detailed row mein do. Box tick hona akela test ya proof nahi hai. Unavailable condition ko unchecked rakho aur reason plus missing proof likho. Backend-only condition frontend-only scope se bahar ho toh integration-open status likho, usko verified ya project-wide complete mat batao. Not-applicable condition ke saath `N/A` aur specific reason likho, `[x]` mat lagao. Final checklist ka matlab hai har item verified, documented N/A ya honestly open ho. Is template ke alawa complete per-condition Markdown table chat mein dena mandatory hai.

### Scope aur workflow

- [ ] `P0-A` — Dono current governing documents aur applicable precedence read, scope aur project mode verified.
- [ ] `P0-B` — Exact current unit, stable ID/path, scope roster, X/Y aur one-unit approval verified.
- [ ] `P0-C` — Initial baseline, user changes, evidence status, approved writable boundary aur current tracker verified.
- [ ] `P0-D` — Structure first, current-unit work repeated aur har gate par tracker saved.
- [ ] `P0-E` — Frontend-only MSW evidence, backend integration status aur frontend runtime completion separate recorded.

### 01–09 — Feature aur data

- [ ] `01` — Existing features, permissions, branding aur legitimate control states preserved.
- [ ] `02` — Complete before/after feature inventory aur moved items mapped.
- [ ] `03` — Available source, documented contracts aur prior reports verified.
- [ ] `04` — Safe verified defects fixed and relevant checks rerun.
- [ ] `05` — Data sources, mock isolation and no fabricated business values verified.
- [ ] `06` — Sidebar/domain/submodule/API ownership and documented exceptions verified to available evidence.
- [ ] `07` — UI-to-contract/types/schema/mock/query/render mapping and API envelopes verified.
- [ ] `07a` — Resource identity, request parameters and filter wire values verified.
- [ ] `08` — Mutation key lifecycle, pending safety and cache reconciliation verified.
- [ ] `09` — Every control and handoff delivers its verified outcome.

### 10–17 — Structure aur code

- [ ] `10` — Canonical structure, route ownership and allowed framework exceptions verified.
- [ ] `11` — Domain ownership, five gates, file count, required split and promotion checked.
- [ ] `12` — Root quarantine and mandatory or conditional module artifacts verified.
- [ ] `13` — Isolation, API boundaries, WET, imports and approved infrastructure verified.
- [ ] `14` — Documentation trio, 22 sections, host signatures, harness and portability evidence checked.
- [ ] `15` — Naming, case, component responsibilities and line limits verified.
- [ ] `16` — TypeScript, data-flow comments, JSDoc and code-quality rules verified.
- [ ] `17` — Thin route/main, dependency direction and module-local ownership verified.

### 18–25 — State, forms aur security

- [ ] `18` — Server/UI/URL state, scope-aware query keys and session isolation verified.
- [ ] `19` — Loading, boundaries, recovery and route states verified.
- [ ] `20` — Form schema, step validation, invalid-field focus and input bounds verified.
- [ ] `21` — Unsaved changes, confirmations and destructive-action protection verified.
- [ ] `22` — Permissions, denied UI and actual server evidence or backend-unavailable status verified.
- [ ] `23` — Auth transport, tenant/session isolation, cache teardown and applicable CSRF verified.
- [ ] `24` — Sensitive data, storage, env, logs and applicable security controls verified.
- [ ] `25` — Applicable realtime, flags and authorized async export verified.

### 26–34 — UX, tests aur delivery

- [ ] `26` — Async states, safe errors, toast behavior and null-safe display verified.
- [ ] `27` — Table integrity, search, filters, sorting, responsive actions and combobox verified.
- [ ] `28` — Dates, currency units, export parity, performance and measurable budgets checked.
- [ ] `29` — Theme tokens, both modes, layering and motion rules verified.
- [ ] `30` — Required viewports, zoom, long text, mobile table and drawer checked.
- [ ] `31` — Accessibility, keyboard, focus, contrast and reduced motion checked.
- [ ] `32` — EN/HI key parity, actual rendering and applicable language-switch regression checked.
- [ ] `33` — Meaningful tests, MSW scenarios, harness, coverage and applicable E2E checked.
- [ ] `34` — Tooling, changed files, final diff, docs, freeze gates and evidence checked.

### Final aur next-unit decision

- [ ] `FINAL-A` — Complete fresh inventory and no-sampling recheck finished, including applicable EN/HI views.
- [ ] `FINAL-B` — Every 01–34 and P0 condition has a chat table row, evidence and final status. Not-applicable rows have a reason.
- [ ] `FINAL-C` — Possible pending fixes = 0, possible pending checks = 0, missing rows = 0. Unavailable evidence is explicitly open.
- [ ] `FINAL-D` — Correct frontend-only/integration status and X/Y reconciled. No unsupported completion claim.
- [ ] `FINAL-E` — If another unit remains, exact ID/path is pending approval and work has not started. If all units finish, final scope reconciliation is complete.

[END — FRONTEND EVERY-MESSAGE RULES]
