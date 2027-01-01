---
name: frontend-submodule-audit
description: >-
  Mandatory P0 execution protocol for auditing, fixing, and re-verifying ONE web frontend
  submodule at a time (Next.js, TypeScript, React, Tailwind, TanStack Query, Zustand) across
  all roles using Gates 1-10, checkpoints 01-34, strict 1:1 API ownership, Roman Hinglish
  checklist reporting, and explicit stop-before-next-submodule user approval. Use this skill
  for EVERY frontend submodule audit, repair, check, or re-verification task.
---

FRONTEND — AUDIT, FIXES AUR DOBARA JAANCH
Scope = [role / domain / submodule / path]
Stack = Next.js, TypeScript, React, Tailwind, TanStack Query, Zustand
Sabhi roles. Diya hua scope lo, last modified folder se guess mat karo. Updates, checklist aur final simple Roman Hinglish mein do. Paths, commands aur IDs asli rakho.

EK BAAR MEIN SIRF EK SUBMODULE [P0]
• Tree, routes aur tracker se scope ki list, stable IDs aur paths lo. Role/domain/list se ginti aur order tay karo. Ek approval = ek submodule. Current flow ki dependencies aur shared checks jaancho. Doosre unit ka audit, planning, fix ya test background mein bhi mat shuru karo.
• Pehli baar user ka chuna unit lo, warna scope ka pehla pending unit. Resume par current ka adhoora kaam poora karo. Pichhla unit poora hai toh pehle neeche ka approval rule lagao. Purani haan se agla unit kabhi auto-start mat karo.
• Pehle structure aur P0, phir P1, P2. Current unit ka har chhoota, partial, ❌ ya ⚠️ checkpoint khud jaancho. Har safe in-scope galti, chhoti ya purani bhi, bina dobara permission fix karo → failed case aur regression checks phir chalao → tracker update karo. Jab tak mumkin hai, repeat karo. “Baaki fix karun?” mat poochho.
• Rukavat par logs aur safe alternatives jaancho. Baaki current kaam poora karo. Sirf zaroori access, product decision, scope badlaav ya irreversible action par sawaal karo.
• Har gate par original rules phir padho. User edits, archives, security, privacy aur contracts bachao. Unauthorized files/packages mat badlo. Missing reference, conflict ya pending split likho. Permissions, formulas, contracts ya results invent mat karo.

Governing documents
- WEB_FRONTEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md
- WEB_FRONTEND_UI_UX_DESIGN.md

Sirf authorized frontend files badlo. Backend read-only hai. Unrelated host aur sibling code mat badlo. Frontend ko approved local setup mein chalao. UI ke business flows ko real test backend par verify karo. Sirf source check hua toh runtime open rakho. Real payments, customer communication aur production writes mat karo.

GATE 1 — HAR FEATURE BACHAO [P0]

01. UI aur business functionality bachao. Koi page, field, button, column, permission, control, navigation, export ya workflow delete, hide, disable, disconnect, comment-out, simplify karke kam ya placeholder se replace mat karo. Adhoore features poore karo. Branding, legitimate access restrictions aur mobile par desktop ki saari functionality bachao.

02. Edit se pehle routes, tabs, modals, actions, forms, KPIs, charts, filters, sorting, search, pagination, downloads aur conditional flows ki inventory banao. Baad mein har purana entry point, action aur expected result milao. Move ya split mein purani aur nayi jagah map karo. Koi feature toota toh restore karke phir jaancho.

03. Source, controllers, DTOs, schemas aur host contracts padho. Endpoints, permissions, fields, business logic, calculations ya test results invent mat karo. Pichhli report ko current code se milao.

04. Har verified problem ka actual source fix karo. Sirf recommendations par mat ruko. Runtime unavailable ho toh bhi baaki source repairs aur available checks poore karo.

GATE 2 — LIVE BACKEND AUR STRICT API OWNERSHIP [P0]

05. Production mein har query aur mutation @/lib/api ke apiFetch<T> se real endpoint par jaaye. Dropdowns, plans, users, branches, KPIs aur catalog asli API se aayen. Fake records, demo values aur failure par mock fallbacks mana hain. MSW fixtures sirf tests ya isolated development mein rakho.

06. Web Frontend Rule 11. Har submodule mein ek config/[role]_[submodule].url_config.ts ho. Sirf [ROLE]_[SUBMODULE]_ROUTES aur [ROLE]_[SUBMODULE]_API typed as const exports hon. Har API URL ka complete prefix, method, controller aur 1:1 backend owner verify karo. Sibling lookup, cross-domain ya cross-role API, hidden proxy, wrapper bypass aur config ke bahar hardcoded URLs mana hain. libraries_overview mein users/directory nahi aa sakta. Composite flow ke liye verified owning endpoint lo. URLs API base ke relative aur dynamic paths typed builders se hon. Missing endpoint par UI bachao, verified gap likho.

07. ApiResponse<T> discriminated union, generated OpenAPI types, Zod boundary validation, DTO limits, enums, nullability, errors, pagination metadata, filters aur sorting milao. Har field, KPI, relationship aur chart ka asli source trace karo. Raw fetch/axios, magic HTTP numbers aur double wrapping mana hain. StatusCodes aur canonical fetch/create/update/delete/export names use karo.

08. Har POST/PUT/PATCH/DELETE mein UUIDv4 Idempotency-Key do. Ek confirmed intent par ek key, retry par wahi, naye intent par nayi. Double submit roko. Financial, destructive aur permission-sensitive actions mein optimistic success mat dikhao. Server result se cache reconcile aur affected queries invalidate karo.

09. Har control ka handler, state, applicable API ya local action, feedback aur updated UI jaancho. Empty handler, TODO, fake success, disconnected filter aur half-wired CRUD/export mat chhodo.

GATE 3 — STRUCTURE AUR ISOLATION [P0]

10. src/app/frontend_{role}/{role}_{domain}/{domain}_{capability}/ rakho. Strict snake_case, ek hi route tree, zero route groups. Domain ke neeche sirf ek business level. Sub-submodules mana hain. Drawer, modal, wizard step aur internal views components/ mein rakho. [id], [...slug], @slot jaise allowed Next.js folders sirf route infrastructure hain. _private non-routable rahe. Inhe business nesting samajhkar mat hatao.

11. Har genuine business domain ka primary sidebar label saaf rakho. Unrelated domains, *_and_* mergers aur vague operations, management, resources, facilities, hub ya misc buckets mat banao. Actual routes, UI, mutation owner aur entity dekhkar har submodule ke 5 gates record karo.
   a. Independent navigation tab ya URL
   b. Independent state aur lifecycle
   c. Executable business source files ki sahi ginti
   d. Alag se test karne ki kshamata
   e. Backend entity lifecycle aur 1:1 API contract
   Target 5–20 business files. Route stubs, docs, config, contracts, locales, mocks aur tests mat gino. Single card, badge ya action ke nano-modules mana hain. <3 files ke nano-modules mana hain. >25 counted files aur 3+ poori tarah alag operational workflows hon toh qualifying workflows ko same domain ke sibling submodules mein split karna zaroori hai. 3+ distinct complex workflows par Domain Promotion Law ko alag jaancho. Laagu ho toh dedicated domain mein siblings rakho. Sirf total file count dekhkar cohesive flow mat todo. >25 par count, workflows aur decision ka saboot do. File ko chhoti files mein baantne se submodule split prove nahi hota. Approved scope mein required split khud karo. Routes, links, contracts aur features recheck karo. Unresolved split ya rule conflict ko poora mat bolo.

12. Domain root mein layout.tsx, redirect page.tsx, domain doc trio aur submodules. Submodule root mein approved route entries, doc trio aur canonical category folders. Business code components/, hooks/, api/, state/, types/, schemas/, constants/, utils/ mein rakho. Locales, mocks, tests, contracts aur config apne folders mein rakho.

13. Cross-role, sibling business imports, parent shared/common business buckets, shared business stores, clients, types, fixtures, caches, barrels aur cycles mana hain. Business code module-local rakho. Sirf approved zero-business infrastructure share karo. Navigation typed URLs aur query params se ho. {role}_navigation/ mein sidebar, header aur menu configuration rakho. Role navigation sirf _ROUTES le. _API sirf owner ka API client aur isolated MSW handlers lein. Sibling ko dono exports import karna mana hai. Cross-links approved URL dispatch se ho. Handwritten code aur tests mein @/ absolute imports rakho.

14. Submodule ko independently test aur repair kar sako. [role]_[submodule]_features.md ke YAML aur 22 sections (20 harness, 21 portability, 22 deliverables), _forbidden.md aur _theme_contract.md ko current code se milao. Stale references bhi fix karo. contracts/host-stubs.d.ts ko actual host signatures, generics aur return types se milao. Adhiktam 7 approved infra contracts. Hidden dependency mat rakho.

GATE 4 — CODE QUALITY

15. Components [Role][Submodule][Name].tsx, hooks use[Role][Submodule][Name].ts, stores use[Role][Submodule]Store.ts aur baaki [role]_[submodule].{api,types,schemas,constants,query_keys}.ts. Generic names, double prefix, confusing abbreviations aur import case mismatch fix karo. Hard line limits — component 300, hook 150, utility 120, Zustand 180, schema/type/API 200. Responsibility se split karo. Ek file mein ek primary component.

16. TypeScript strict rakho. Unsafe any, as any, @ts-ignore, @ts-nocheck, magic business values, console debugging, unstable list keys aur duplicate calculations hatao. Types, schemas aur constants isolate karo. Approved packages aur lockfile follow karo. Type-only imports, @/lib/logger, stable IDs aur file responsibility comments rakho. Unauthorized upgrade mat karo.

17. page.tsx → ek components/[Role][Submodule]Main.tsx → Hooks → API / UI Store. Page thin, Main layout, derived data ka ek owner. Components mein direct API, complex calculations, validation orchestration aur unnecessary effect chains mat rakho.

GATE 5 — STATE, ROUTING AUR FORMS

18. TanStack Query v5 server data ka owner hai. Zustand sirf transient UI ke liye. API responses Zustand ya Context mein mat rakho. api/[role]_[submodule].query_keys.ts mein session se QueryTenantScope lo. Keys mein applicable role, submodule, tenantId, branchId, verified session userId, resource ID aur filters rakho. Reads, mutations aur invalidations milao. Session badalne par purana data dikhna nahi chahiye. URL search, filters, sorting aur pagination actual API tak le jao. Scope badalne par stale responses aur placeholderData leak roko. Mutation mein isPending aur useQuery mein v5 API rakho.

19. Server Components default rakho. Interactive files mein "use client". loading.tsx skeleton, error.tsx with Retry, branded not-found.tsx aur section-level Error Boundaries jaancho. KPI ya table fail hone par doosra section usable rahe. Recovery action dobara chalao.

20. Har non-trivial form par RHF v7 + Zod (zodResolver) lagao. Ismein create, edit, action modal aur 3+ fields wale saare forms shaamil hain. Create defaults saaf, edit data API se. DTO limits, phone/PIN/OTP, numeric ranges, password visibility, upload type/size aur har wizard step validate karo. Invalid submit par pehla invalid field reveal, scroll aur focus karo. Server field/root errors dikhao. Failure par input bachao. Request pending ho toh double submit roko.

21. Dirty forms, edited modals aur wizards mein useUnsavedChangesGuard se exit aur in-app navigation protect karo. Application ke destructive aur financial actions par useConfirm(), irreversible case par Type-to-Confirm lagao. window.alert/confirm aur single-click destruction mana hain.

GATE 6 — SECURITY AUR PRIVACY [P0]

22. Permissions se UI control karo. Actual server enforcement, resource access, masked fields, 401/403 aur denied actions ka evidence dekho. Restricted data expose mat karo. Sirf guard dekhkar live behavior verified mat likho.

23. Central apiFetch mein approved auth transport, cookie credentials, CSRF, Accept-Language, authorized tenant context, single-flight refresh aur session expiry handling jaancho. Logout, final 401, user, role, tenant ya branch switch par queryClient.clear() aur store reset jaancho. Purane requests ka data agle session mein mat aane do.

24. Central validated env, secret scan, security headers aur source-map restrictions jaancho. productionBrowserSourceMaps:false rakho. Client mein private secrets, direct storage access, persisted business entities, credentials ya financial records mana hain. Sensitive values mask karo. Logs, analytics aur errors mein PII/financial data mat bhejo. Sensitive credentials, OTP, full IDs ya bank data copy/share mat karao.

25. Real-time ke liye @/lib/socket, cleanup, reconnect aur missed-event recovery rakho. Flags useFeatureFlag() se lo. Full tenant export sirf authorized top-level roles ke liye secure asynchronous flow se do.

GATE 7 — UX, TABLES AUR PERFORMANCE

26. Loading, success, empty, filtered empty, error, retry, permission denied, offline aur partial states rakho. Matching skeleton, EmptyState aur stable toast IDs do. displayValue() mein 0 aur false bachao. Error ko UI/toast tak trace karo. Raw error.message, err.message, stack ya internals mat dikhao. JS, network, timeout aur unknown par localized fallback do. Verified safe domain message plain text mein dikhao.

27. Headers, cells aur colSpan milao. Search, filters, sorting, server pagination, KPI filtering aur reset chalao. Async ya >20 options mein searchable combobox do. Popover portal, viewport clamping, auto-flip, outside click, keyboard aur visible mobile actions jaancho.

28. API par UTC ISO 8601 aur display mein locale-aware dates/numbers rakho. Integer minor units aur currency code se module-local Intl.NumberFormat use karo. Export aur print mein bhi hardcoded currency check karo. Search debounce >=300ms, >50 unpaginated rows ki virtualization, heavy imports lazy, next/image aur next/font use karo. Re-renders, repeated calls, leaks, layout shifts aur budgets jaancho. Route JS <200 KB aur initial JS <500 KB gzipped, LCP <2.5s, INP <200ms, CLS <0.1. Actual measurement ka context do.

GATE 8 — THEME, MOBILE AUR ACCESSIBILITY

29. Existing palette, dark/light modes, globals.css, :root, .dark aur @theme inline ke semantic tokens milao. Hardcoded colors, arbitrary CSS, unauthorized inline styles aur semantic opacity hacks hatao. Typography, spacing, borders, shadows, surface contrast, z-index, Lucide, ApexCharts aur motion-safe transitions jaancho. z-10 sticky, z-20 navbar, z-30 modal/drawer, z-40 popover/tooltip, z-50 toast/critical alert. Portal, focus aur overlap jaancho. Har z-50 ko blindly mat badlo. Printable screens, keyboard shortcuts aur touch alternatives bachao.

30. 320, 375, 425, 768, 1024, 1440 aur 1920px, 200% zoom aur 2× text par pages, forms, modals, drawers, charts, dropdowns aur tables jaancho. Overflow, clipping, overlap aur hidden actions fix karo. Mobile drawer, stacked filters, single-column forms, responsive KPIs, card-stack ya scoped table scroll, keyboard, safe area aur reachable footers rakho. Tablet sidebar aur desktop layout jaancho. Essential data bachao.

31. WCAG 2.2 AA, semantic HTML, keyboard, labels, focus visibility, trap, restoration, screen-reader feedback, contrast aur project ke 44×44px touch targets jaancho. Status sirf color se mat dikhao.

GATE 9 — LANGUAGES, TESTS AUR RECHECK

32. Har route, secondary tab, lazy view, table, modal, drawer, wizard, tooltip, validation, toast, ARIA aur export/print ka hardcoded UI text localize karo. next-intl ke locales/[role]_[submodule]_{en,hi}.json, unique {role}_{submodule} namespace, placeholders, plurals, dates, numbers aur merge collisions milao. Har key → useTranslations ya approved server/prop path → EN/HI mein actual rendered output verify karo. Dono languages mein navigation, filters, modals aur validation chalao. Hook count ya file presence se pass/fail mat do. Contract-fixed headers aur safe backend messages bachao.

33. Meaningful tests bachao. Fixed defects ke regression tests jodo. Test fixtures contract se milao. Repo scripts se typecheck, ESLint, Prettier, i18n merge, build, Vitest/RTL, applicable Playwright, accessibility aur dependency/secret checks chalao. Failing test, assertion, validation ya quality gate ko delete, skip ya weak mat karo. Nested views mein EN↔HI switch, safe error aur modal regression tests rakho. Har failed case ko fix karke phir chalao. Disposable copy mein standalone tsc aur MSW (populated, empty, 500, timeout, 401/403) chalao. Alag temporary copy mein feature ko alag karke host build aur siblings ki independence jaancho. Asli feature delete mat karo.

34. Badli hui files phir kholo. Final diff, dependencies, API ownership, structure, security, behavior aur feature inventory milao. Docs aur tracker update karo. Original 14 Frontend Delivery Freeze gates aur dono Definition of Done checklists ko evidence se milao. Applicable INTEGRATION_GUIDE.md aur RE_AUDIT_CHECKLIST_RESULT.md ko delivery location mein rakho. Last edit se purane results invalid hue hon toh related checks phir chalao.

GATE 10 — CURRENT UNIT KI FRESH JAANCH [P0]
• Final se pehle current source se is unit ki inventory dobara banao. Unchanged files, nested flows aur alternate branches bhi gino. Purane ticks ko proof mat maano.
• Har feature aur rule ko pehli list, final diff aur tracker se milao. Chhoote, duplicate, moved aur untested items dhoondo. Sampling mana hai. Saare routes aur nested states ko dono languages mein kholkar missing keys, raw errors, layering aur responsive behavior dobara jaancho. Locale files, green tsc aur main screen se poore UI ka proof nahi milta.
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
[END — FRONTEND]
