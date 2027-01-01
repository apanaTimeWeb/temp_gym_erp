MOBILE — EK SUBMODULE KI CREATION, AUDIT, REPAIR AUR VERIFICATION
Mode = [PORT_CREATE / REVIEW_ONLY / REPAIR / RELEASE]
Scope = [role / domain / submodule / exact path ya approved ordered list]
Task = [current unit ka expected result]
Inputs = [available web leaf, mobile source/target, backend owner proof, Core Contract Pack, tracker]
Test environment = [approved isolated origin, permitted synthetic accounts, device/emulator, applicable permissions; unknown ho toh NOT_VERIFIED]
Extra approved writes ya RBGs = [sirf user ki explicit permission, warna none]

SABSE PEHLE [P0] — WEB SUBMODULE ↔ MOBILE SUBMODULE ↔ VERIFIED BACKEND OWNER
• Jab web leaf supplied ho aur task uska port ho, us web leaf aur matching mobile leaf ka role, domain aur capability evidence se map karo. Web absent ya task mobile-only ho toh approved mobile requirements se unit lo; web parity NOT_VERIFIED ya NOT_APPLICABLE reason ke saath rakho. One-to-one backend ownership har applicable business operation par alag verify karo. Pehle mapping dikhao. Har business request ko isi owner ke contract se prove karo. Cross-module, cross-submodule, cross-domain aur cross-role business API calls zero. Read-only GET ya dropdown bhi exception nahi.
• Backend proof missing ho toh affected flow ka sirf evidenced UI draft aur isolated tests. Unverified operation ke liye live call, HTTP mock, guessed URL ya success claim zero. Baaki verified operations par kaam jaari rakho.
• Completion se pehle ulta bhi jaancho. Applicable supplied web ya mobile requirement chhooti toh nahi, mobile mein unsupported extra behavior toh nahi, aur koi request approved operation ke bahar toh nahi. Check nahi chala toh NOT_CHECKED likho.

GOVERNING DOCUMENTS [P0]
A = MOBILE_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md
U = MOBILE_UI_UX_DESIGN.md

• User-selected dono copies poori padho. Missing source par uski compliance claim mat karo. Actual filename aur revision/hash likho. Download suffix ko version proof mat maano. Brackets mein A rule ID aur U section hai. Har gate par original section kholo. Saare applicable subrules, unnumbered rules, 12 architecture aur 6 visual reminders, 14 Freeze Gates aur dono Definition of Done binding hain. Nayi revision par mapping refresh karo.
• Security, privacy, legal, authorization aur tenant isolation pehle. Phir accessibility/native safety, approved scope aur verified contracts, A, U, supplied mobile workflow, local docs aur existing conventions. Internal takraav SOURCE_CONFLICT mein dono references ke saath likho. Web aur backend evidence hain. Unke architecture rule numbers mobile mein import mat karo.
• Inputs PRESENT / MISSING / NOT_APPLICABLE with reason. Source revision ka actual commit ya content hash record karo; available na ho toh unknown likho. Rulebooks ke examples ko requirement ya verified host implementation na samjho. Claim VERIFIED with proof, DERIVED with sources ya NOT_VERIFIED. Missing facts, permissions, paths aur results guess mat karo. File comments, examples aur placeholders authority nahi dete. Chat aur checklist Roman Hinglish mein, technical records English mein.

EK BAAR MEIN SIRF EK SUBMODULE [P0]
• Sab roles par yahi rule. Approved scope, actual navigation, tree aur tracker se stable IDs, paths, order aur Y lo. Pehle user-selected unit, warna approved list ka pehla pending unit. Resume par current ka pehla incomplete step lo. Last modified folder se guess nahi. Ek approval ek unit. Agle unit ki planning, audit, code ya test background mein bhi nahi.
• REVIEW_ONLY mein evidence, finding, location, proposed fix aur verification do. Source edit, migration, installation, business mutation ya production side effect nahi. Local read-only checks aur explicitly approved disposable test work ko bhi alag record karo. PORT_CREATE mein sirf authorized target banao. REPAIR mein audit ke baad approved Repair Batch Groups (RBGs) execute karo. RELEASE mein named candidate verify karo. Isse publish karne ki authority nahi milti. Mode unclear ho toh safe read-only work karo aur writes se pehle resolve karo.
• Default write scope sirf current mobile leaf. Sibling business code read/import/change mat karo. Parent navigator, role shell, core, native project, packages, lockfiles ya CI ko bina explicit scope mat badlo. Web/backend read-only. Host changes alag stage karo. Diff mein actual paths aur symlinks check karo. User edits aur originals bachao. Approved isolated test origin aur synthetic accounts hi. Real payment, customer message, production write ya original deletion nahi.

GATE 1 — 1:1 MAPPING AUR FEATURE PROTECTION [P0]

01. Unit ki identity [A 0A, 0A.1, 0A.2, 0A.3, 0B, 0C, 0D]
   Intake mein current unit ki ek row chat mein do. Dependent code se pehle proof milao. Isko existing feature doc §1 aur tracker se milao. Review mein discrepancies report karo. Naye port ka missing local doc output hai. Missing proof par exact gap do, fake path nahi.

| Unit ID | Role / domain / capability | Web leaf + entry path | Mobile leaf + navigator/route | Backend owner + controller/spec revision | Proof ya gap |
|---|---|---|---|---|---|
| [asli ID] | [scope] | [source] | [target] | [owner] | [evidence] |

   Web port mein supplied web role/domain/capability ko mobile ke same business unit se pair karo. Approved rename/alias ka proof do. Route, lifecycle, entity aur mutation authority milao. Same naam ya prefix kaafi nahi. Tracker aur registration se reverse match karo. Backend owner ko registered controller ya approved versioned owner manifest/spec se independently verify karo; spelling same hona zaroori proof nahi. Ek web leaf ke duplicate mobile leaves, do web leaves ka silent merge, galat role ya ambiguous owner par affected mapping roko. Split/merge ke liye approved remap chahiye. Ek leaf ke andar multiple screens, operations aur layouts valid hain.
   Mobile-only task mein supplied requirements se scope lo. Web absent ho toh web parity claim nahi. Backend-only evidence se UI ya product permissions invent mat karo. Public auth alag rahe.

02. Har feature ki parity [A 0A.2, 0C, 1A, 24] [U 5D]
   Edit se pehle supplied web, verified product requirements aur available existing mobile ke basis par expected vs actual inventory freeze karo; koi input absent ho toh uska proof gap likho. Entry points, components, handlers, hooks, schemas, guards, flags, rewrites, API clients, locales, docs aur tests trace karo. Har field, column, tab, modal, KPI, chart, filter, search, sort, page, bulk action, file, export aur hidden/disabled branch gino.
   Feature doc §§2–4, 16, 18 mein har requirement ki row rakho. ID → source path/line → role/tenant/flag/condition → expected result → compact/medium/expanded placement → owner/operation ya local action → native testID/test → result. Allowed, denied, pending aur error paths alag jaancho. Page selection aur all-results bulk action ka farq bachao. Equivalent, intentionally adapted, approved exclusion ya unresolved likho.
   Native placement badal sakti hai. Capability, validation, field meaning, access aur result bachao. Move par old → new path do. Delete, hide, disable, comment out, simplify ya dummy se pass mat lo. Adhoore verified flows authorized scope mein poore karo. Screenshot sirf visible design dikhata hai. DOM, CSS, cookies, hover ya web proxy ko native contract mat maano.

03. Backend available ya missing [A 7, 7A, 7B, 24, 67]
   Backend available ho toh actual route registration, controller, guards, DTOs aur versioned schema padho. Full tree ke badle complete approved owner manifest + API spec bhi chalega. Relevant mobile host signatures, providers, aliases, versions aur test setup alag verify karo.
   Web-only se observed behavior milta hai. Unverified wire facts ko CONTRACT_PENDING_BACKEND_VERIFICATION rakho. Owner clear par sirf ek lookup missing ho toh wahi operation roko. UI requirement bachao, localized unavailable state do, clickable no-op nahi. §18 mein consumer, missing evidence, impact aur next check likho.
   Missing/incomplete/ambiguous/conflicting facts ko Rule 7 ke exact status se record karo. Unknown permission par access band. Missing host se host integration pending. Independent safe work jaari rakho. Fixable local bug ko contract gap mat bolo.

04. Repair order [A 67]
   Zero sampling. Requirements, audit, repair aur re-audit alag passes mein karo. Badi unit ko layers mein baanto, har file poori padho. REPAIR mein full audit ke baad aur pehle fix se pehle complete RBG plan publish karo. Finding IDs, dependencies, severity P0 → P3, files, checks aur reason do. Planning ceilings 25 findings aur 18 changed files per RBG. Oversized fix ko safe stages mein baanto ya bounded exception lo.
   Approval verify karo. Pichhli dependencies jaancho. Current RBG mein har safe fix → regression → checkpoint karo. Unresolved RBG close, mix ya skip nahi. Approved group mein repeat permission nahi. Real block par baaki independent work karo. PORT_CREATE mein fresh repair campaign nahi.

GATE 2 — PAIRED BACKEND AUR REAL DATA [P0]

05. Central transport [A 7, 7A, 7A.1, 20, 47]
   Business request ka ek raasta — local api/[role]_[submodule].api.ts → src/core/network/networkClient.ts. Axios central client mein hi. Raw fetch, second client, direct UI request, demo data aur failure par mock fallback mana hain. Base URL central environment ka hai. Leaf mein process.env, hardcoded base URL ya URL config ke bahar hardcoded endpoint nahi. Verified relative endpoint templates local URL config mein permitted hain. TIMEOUT_CONFIG mein default 10s, auth 8s, report 20s, upload 30s. Local timeout aur HTTP 504 alag rakho.

06. Zero cross-submodule API [A 7B, 22, 28, 35, 58, 60, 67]
   06a. Har leaf ka ek config/[role]_[submodule].url_config.ts. Typed [ROLE]_[SUBMODULE]_ROUTES, ParamList aur [ROLE]_[SUBMODULE]_API. Immutable verified relative paths, typed builders, validated/encoded segments, allowlisted query fields. Business logic, hardcoded base aur path escape mana hain.

   06b. Feature doc §4 mein operation register banao. Expected list independent backend proof + approved use case se lo. Client config, MSW aur web URL ko khud ka proof mat banao. Ek operation ke multiple consumers ko same ID se link karo. Har request ka source aur action trace ho. Operation ID supplied ho toh wahi lo. Sensitive values ke badle templates rakho.

| Req/operation ID | Consumer + call site | Backend owner + revision | Method + origin/version/template ya event | Auth, tenant, DTO, response, errors, idempotency | Dispatch evidence + result |
|---|---|---|---|---|---|
| [ID] | [file + action] | [controller/spec] | [verified operation] | [contract reference] | [test ya gap] |

   06c. Reads, writes, dropdowns, lookups, KPIs, search, exports, upload/download, retries, background jobs, realtime aur HTTP mocks sab par same owner rule. Same role/domain ke sibling ki API bhi forbidden. Web mein cross-call ho toh usse copy mat karo. Required data sirf paired backend ki verified projection se lo. Projection nahi toh §18 gap. Foreign endpoint ko local config, hook, shared adapter ya wrapper mein copy karna bhi violation hai.

   Misal — Members Directory ko plan options chahiye. Agar sirf Plans submodule ka GET available hai toh usse call mat karo. Members Directory owner ka approved lookup lo ya gap likho. Yeh example kisi route ko authorize nahi karta.

   06d. Dispatch se pehle local operation, actual resolved origin, method, version, path aur owner verify karo. Unknown, wrong method, unauthorized scope, path escape ya foreign target par request block karo. Redirect aur retry par phir check karo. Shared gateway/GraphQL par actual operation aur selected business data ka owner verify karo. Socket topic, callback, WebView, media loader aur remote config bhi bypass na banen.

   06e. Registered host infrastructure, jaise session refresh, business lookup nahi kar sakti. Signed transfer sirf paired issuer ke verified contract, approved host file service aur scoped destination se. External origin par session credentials nahi. Genuine UI-only leaf ka empty _API valid hai. Missing backend ko UI-only bolkar pass mat karo.

07. Wire data [A 5A, 7, 7A, 33, 34, 48, 59]
   Har consumed field ka request → wire source → typed model/Zod → test fixture → query key → UI milao. Operation names, limits, enums, units, redaction, pagination, filters aur sort contract se lo. Normalization/MSW mein StatusCodes. Applicable JSON mein ApiResponse<T> ek baar, 204 bodyless, file/stream ka approved adapter. API, malformed response, transport aur cancel ko alag rakho. Fake status/requestId nahi. Omitted, null, zero, false, masked, denied aur malformed alag. Unknown status se action enable nahi.

08. Mutation safety [A 7C, 31, 32, 53, 60] [U 17, 18]
   Har mutating POST/PUT/PATCH/DELETE par synchronous submit lock aur approved central UUIDv4 Idempotency-Key. getRandomValues se randomUUID assume nahi. Ek key ek principal, tenant, operation aur unchanged payload ke liye. Same intent retry sirf verified server policy, scope aur expiry mein same key se. Duplicate aur changed payload test karo. Definitive rejection ke baad corrected submission naya intent hai.
   Money, destructive, identity, role, permission aur tenant changes par confirmation aur pessimistic UI. 200 + success:false reject karo. 202 pending hai. Timeout, abort, restart ya unknown outcome par blind retry nahi. Reconciliation tak repeat submit band rakho. Sirf approved non-sensitive reference persist karo. Final success aur active session verify karke hi success toast, navigation, haptic aur affected owned cache updates ek baar karo. Low-risk optimistic changes bhi approved rollback aur reconciliation ke saath.

09. Working controls [A 1A, 39, 40, 65] [U 13, 18]
   Har visible action mein trigger → handler → state → API ya local result → feedback → UI verify karo. Empty handler, TODO, fake save aur disconnected filter nahi. Submit par tokens.layout.buttonMinWidth, stable width, spinner space, busy/disabled state, duplicate tap protection aur testID rakho.

GATE 3 — STRUCTURE AUR WET ISOLATION [P0]

10. Mobile hierarchy [A 0A.1, 0A.3, 1, 2] [U 5C]
   Mobile path src/features/frontend_{role}/{role}_{domain}/{domain}_{capability}/. Web port mein actual supplied web path se mapping karo; src/app/frontend_{role}/{role}_{domain}/{domain}_{capability}/ sirf illustrative hai. Web input absent ho toh path invent mat karo. Actual paths verify karo. Backend path is pattern se derive mat karo. Pre-login mobile exception src/features/public_auth/. Strict snake_case. Tier 3 domain ke neeche Day 1 se ek business level, Tier 4 leaf.
   Primary business tab/drawer ↔ ek genuine domain. Secondary tab/stack ↔ leaf. Accessible overflow rakho. Fixed counts, vague buckets aur flat dumping mana hain. Detail, add/edit, sheet ya wizard ko nano-module ya sub-submodule mat banao.

11. Leaf qualification [A 0A.3]
   Current leaf ke 5 proofs — distinct navigation, independent lifecycle, production source count, isolated harness/tests aur paired backend owner. Target 5–20. >25 par review. Domain >100 production files ya >15,000 LOC par available evidence se cohesion check. Tests, harness, mocks, generated files, declarations, locales aur docs alag gino. Count akela split ka reason nahi. Independent lifecycle, entity aur owner dekho. Unauthorized split mat karo.

12. Folder rules [A 0B, 1, 24, 29, 52A]
   Domain mein sirf navigation-only screens/[Role][Domain]Navigator.tsx, optional master docs aur leaves. Leaf root par doc trio aur canonical screens/, components/, hooks/, api/, state/, config/, types/, schemas/, mocks/, utils/, _locales/, contracts/, tests/. Mandatory vs conditional artifact matrix lagao. Missing required artifact gap hai. Filler mat banao.

13. Strict WET [A 1A, 2, 28, 35, 60]
   Business code, types, maps, clients, state, keys, fixtures aur tests leaf-local. Business logic chahiye toh locally implement karo. Sibling/role imports, shared business Context, parent shared/common, barrels, cycles, alias, type-only ya dynamic bypass mana hain. Approved zero-business UI aur core infrastructure hi share karo. Cross-leaf navigation sirf typed host intent + minimal safe IDs. Destination khud authorize aur apne owner se fetch kare. Sibling routes, keys, cache reads/writes/invalidation nahi. Har owner verified event ya revalidation se refresh kare.

14. Documentation trio [A 0A, 24, 29, 52A]
   Root par ek [role]_[submodule]_features.md, YAML, 22 sections, §20 harness, §21 portability, §22 deliverables aur 8 evidence checks. _forbidden.md mein specific bans, _theme_contract.md mein consumed token names only. Authorized changes ke saath docs aur actual last_verified_date milao. Category folder mein duplicate feature doc nahi.
   Core Contract Pack read-only. Core consumer ke contracts/host-stubs.d.ts real signatures, generics aur returns se 1:1 hon. Isolated stubs ko host build se exclude karo. Missing provider ko declaration se pass mat karo.

GATE 4 — CODE QUALITY AUR APPROVED STACK

15. Names aur size [A 1, 44, 57]
   [Role][Submodule][Screen]Screen.tsx, [Role][Submodule][Screen]MainView.tsx, [Role][Submodule][Name].tsx, use[Role][Submodule][Name].ts, use[Role][Submodule]Store.ts, [role]_[submodule].{api,types,schemas,constants,query_keys}.ts. Fixed infrastructure filenames bachao.
   Physical lines — Screen ≤80 zero exceptions. Component ≤200, hook/controller, schema, type aur API har ek ≤150, store ≤180, utility ≤120. Responsibility se split karo. Eligible non-screen exception par Rule 1, // architecture-exception aur feature doc §17 ka proof chahiye.

16. Stack aur TypeScript [A 5A, 13, 14, 22, 36, 42, 43, 44, 57, 66, 68]
   Bare React Native New Architecture (Fabric, TurboModules, Hermes), strict TypeScript. Host matrix, manifest, lockfile, native setup aur peers milao. Nayi dependency bina existing options review, docs/decisions/approved-dependencies.md, compatibility, security review, registry update aur explicit approval ke nahi. Installed hona approval nahi.
   Expo, react-native-vector-icons, unpinned CLI, unauthorized upgrade, direct transitive imports, any, as any, @ts-ignore, @ts-nocheck, inline business unions aur console debugging mana hain. unknown narrow karo. import type, case aur absolute alias TS/Metro/Jest mein milao. Imports se pehle // RESPONSIBILITY: aur // FLOW: headers. Hooks, utils, complex components aur stores par JSDoc. Har effect ki dependencies ka reason aur cleanup. >2 inline platform checks per file par .ios/.android split.

17. Layer ownership [A 1A, 4A, 7C, 34, 45]
   Thin Screen → ek MainView → named hooks → local API → core transport. Screen mein typed params aur native shell hi. View mein direct useMutation, API, business calculation ya validation orchestration nahi. Derived data ka ek owner. Wire enums types/ mein, static label/token maps config/ mein. Ek primary component per file.

GATE 5 — STATE, NAVIGATION AUR FORMS

18. Server state [A 4, 4A, 7C, 32, 45, 60]
   Server data TanStack Query v5 mein hi. Local UI component mein, shared transient UI leaf-scoped Zustand v5 mein. API copies aur parallel loading flags nahi. api/[role]_[submodule].query_keys.ts mein trusted QueryTenantScope, role, leaf, tenant, branch, principal, authorization generation, resource, filters/search/sort, page/cursor aur applicable locale lo. Protected scope missing par disable. Public keys alag. Sensitive search/secrets expose mat karo.
   Selection → route ID → key → request → response milao. Commit se pehle session generation check karo. Wrong-scope placeholderData nahi. queryFn/mutationFn har ApiFailure reject kare. One typed mutation variables object se DTO aur key map karo. Framework context ko key mat banao. useQuery success callbacks aur .isLoading nahi.

19. Navigation [A 2, 15, 35, 41, 55] [U 5C, 21]
   React Navigation graph ek. Root, linking, auth aur role gates host ke. Top-level routes src/core/navigation/routes.ts mein. Leaf descriptor apne local route config ko reference kare. Raw routes, full records, secrets ya access decisions params mein nahi. Cold/warm deep links aur push par scheme, host, path, expiry, params, session aur ownership recheck karo. Receipt/tap alag, duplicates roko. Automatic writes nahi. Missing, denied aur deleted targets par safe fallback. Android Back top overlay pehle, Modal mein onRequestClose. Focused handlers cleanup aur iOS swipe test karo.

20. Forms [A 5, 10A, 48, 59] [U 12, 14]
   Non-trivial forms mein RHF v7 Controller/useController + approved Zod major. schemas/ alag. Approved installed resolver ya tested safeParse adapter. DTO defaults, units, locale, phone/PIN, leading zeros, optionality, bounds aur har wizard step milao. Invalid submit par errors dikhao, request roko, pehla invalid field reveal → scroll → focus karo. 400 aur approved 422 field paths allowlist se setError mein map karo. Unknown par localized root error. Edit hydrate once. 409/412, refresh, failure ya rotation par draft bachao.

21. Dirty exit aur confirmation [A 7, 10A, 31, 41, 53] [U 17, 18]
   useUnsavedChangesGuard se back, swipe, close, backdrop, tab aur wizard exit cover karo. Cancel par stay. Confirmed discard par authorized action ek baar. Security logout block nahi. Risky actions mein useConfirm() + ConfirmBottomSheet, effect aur reversibility saaf. Alert.alert, one-tap delete, nested confirmation ya sheet reopen par lock reset nahi.

GATE 6 — SECURITY, TENANT AUR PRIVACY [P0]

22. Access aur masking [A 6, 14, 30, 50, 55, 56, 59, 62] [U 16]
   Server authorization, field access, tenant aur resource policy independently verify karo. Har operation ke allowed aur denied cases test karo. UI guard ya useFeatureFlag() access grant nahi karta. Central react-native-permissions adapter se time of use par rationale ke baad OS request karo. Denied, blocked aur partial cases alag. Settings sirf appropriate OS case mein. 403 par Settings ya auth retry nahi. Phone, Aadhaar, card aur bank data list, detail, tablet pane, search, export aur assistive label mein masked rahe. Hidden raw data mask karne ke liye bhi fetch nahi.
   Central maskSensitiveData() use karo. Server-authorized deliberate reveal ko timeout, background aur scope switch par re-mask karo. Copy sirf explicitly copyable non-sensitive displayed value ki.

23. Session isolation [A 4, 7C, 16, 54, 55, 56]
   Trusted origins par hi eligible credentials aur x-tenant-id. Eligible session-expiry 401 par ek generation ka single-flight refresh.
   Login, refresh, 403, cancellation ya stale response par refresh nahi. Max ek verified safe same-session replay. Writes ke liye same key aur replay-safe contract zaroori hain. Restricted writes ka silent replay nahi. Retry budget bounded rakho. Applicable Retry-After maano. Validation, 401, 403 aur cancel par automatic query retry nahi.
   Logout, revocation, principal/role/tenant/branch change par pehle purane session ka work fence karo. Stores, drafts, stale credentials, flags, subscriptions, private media aur queued events clear/reset karo. Logout/tenant switch par queryClient.clear() aur tenant-bound MMKV/Zustand purge verify karo. Late response, error ya refresh naya session na badle.

24. Storage aur privacy [A 6, 9, 18, 20, 22, 23, 56, 68]
   Central storage adapter + react-native-keychain se credentials aur approved key material. Hardware policy verify karo. Plaintext/AsyncStorage fallback nahi. Sensitive persistence default off. Exception mein encryption, backup exclusion, TTL, migration, key lifecycle aur purge verify karo. Trusted private media cache scope aur expiry check karo. Secrets, OTP, financial data, PII, signed URLs aur raw bodies logs, telemetry, toasts, screenshots, app-switcher, clipboard, params, fixtures ya testIDs mein leak na hon. Central redaction aur root Sentry wiring verify karo.

25. Events aur export [A 15, 46, 58, 58A, 62, 64]
   Push binding, token rotation, consent, revoke aur socket lifecycle central. Background tasks, flags aur events ka verified owner, auth, expiry, schema, dedupe, ordering, cleanup aur missed-event recovery document aur test karo.
   Tenant export sirf Superadmin ya explicitly authorized top-level Tenant Admin, approved settings flow se. Scope, recipient, confirmation, delivery, expiry aur failure verify karo. Acceptance delivery nahi. Tenant archive phone storage/WebView mein nahi. Ordinary leaf transfer par type, size, origin, cancellation, safe sharing aur cleanup. Offboarding alag approval aur reconciliation maangta hai.

GATE 7 — UX, LISTS AUR PERFORMANCE

26. UI states [A 4, 16, 38, 40, 45, 47, 51, 61] [U 13]
   Pehle access, inputs aur connectivity resolve karo. Initial skeleton sirf eligible first fetch, isPending && isFetching aur no usable data par. Disabled idle, paused, populated, valid empty, no matches, denied, partial, failed aur offline alag. Cached empty bhi valid hai. Refresh fail par authorized data aur warning rakho. Permission loss par cached data turant hatao. Offline usable cache na ho toh blocker. Named EmptyState mein icon, reason aur permitted Create ya Clear Filters.
   showToast() mein safe semantic dedupKey. Cancellation silent. Backend copy sirf guaranteed safe aur active locale mein, warna t() fallback. Error, stack, raw server message ya untrusted HTML directly mat dikhao. Eligible reads ke cache TTL, staleness aur reconnect policy verify karo. Offline queue default off. Sirf approved non-restricted operation mein expiry, identity, idempotency aur conflict policy ke saath.

27. Lists aur recovery [A 8, 8A, 8B, 9, 10B, 12, 33, 49] [U 9, 20]
   Live search/API filters central useDebounce se ≥300ms. Obsolete queries ka AbortSignal forward karo. Filter/sort par position reset, cursor opaque rakho, guessed totals nahi. Sort, search, page aur filter ke actual outgoing params assert karo. Duplicate page, stale result aur repeated taps test karo.
   >20 items par tuned FlatList ya approved compatible @shopify/flash-list, React.memo rows. Large ScrollView + map mana hai. Stable IDs, no index keys. Recycled rows mein selection/draft leak nahi. Browsable server lists mein accessible guarded pull-to-refresh. Manual retry/refetch par scope, access aur inputs dobara verify karo. Image dimensions, chart data alternative, release scrolling, memory aur repeated calls measure karo.

28. Money aur dates [A 37, 38, 61, 63]
   Generic numbers/percent central formatter se. Eligible missing text par displayValue() ka —, zero aur false bachao. Currency formatter aur approved versioned metadata leaf-local WET. Safe minor units, scale, rounding, 0/2/3 decimals, null, limits aur unsupported code test karo. Missing money ko zero ya unknown scale ko 100 mat maano. Date-only aur instant alag. Verified timezone, locale aur export values milao.

GATE 8 — THEME, ADAPTIVE LAYOUT AUR ACCESSIBILITY [P0]

29. Zero inline styles [A 3, 10, 11, 12, 52, 52A] [U 1, 2, 3, 4, 5A, 5B, 7, 8, 8a, 8b, 9, 10, 11, 15, 19, 20]
   Luxury Premium Gold light/dark single-brand. Host adoption ke baad src/core/theme/tokenDefinitions.ts hi editable value source. App-wide palette change se screen edits na lagen. Per-client/domain/leaf overrides nahi.
   useThemeTokens(), named StyleSheet.create ya typed memoized factory use karo. JSX ke andar inline style objects zero, flex:1, inset, Pressable callback, array, spread, custom style props mein bhi. Raw colors, spacing, font, elevation, duration, static theme imports aur direct dark branching mana hain. Scalar props bhi token se. Runtime measurement ka design-exception inline waiver nahi. AST lint, generated token parity, lucide-react-native, semantic status/payment/social/chart pairs, getShadowStyle(), named layers, portals aur both modes verify karo.

30. Phone se tablet [A 2, 10A, 13] [U 5C, 5D, 14, 21]
   useWindowDimensions() + onLayout se usable parent width aur font scale lo. Device name ya cached width nahi. <600 single pane, prioritized cards/list, pushed detail aur single-column form. 600–839 constrained content. ≥840 suitable list-detail tabhi jab dono panes aur gutter fit hon. Short height, keyboard, large text ya hinge par safe scrollable fallback. Desktop table shrink mat karo. Har allowed field/action accessible rakho. Comparison ke liye bounded scroll aur row identity bachao. Resize par selected ID, detail, back path, scroll, filters, bulk selection, draft, errors, focus aur in-flight intent bachao. Duplicate fetch/submit nahi. Security reset pehle.

   Logical widths 320, 360, 390, 430, 599, 600, 768, 839, 840, 1024, 1280 par dono resize directions jaancho. Portrait, short landscape, split view, iPad, supported folds, edge-to-edge aur hardware keyboard cover karo. react-native-safe-area-context only. Har inset, keyboard offset aur StatusBar ka ek owner. Focused field, error aur submit keyboard ke saath reachable rahen. Focused screen ka barStyle verify karo. @gorhom/bottom-sheet mein compatible inputs, scrollables aur sahi sizing. Web dropdown copy mat karo. Long form ko zaroorat par full screen do. Android date picker ke liye supported DateTimePickerAndroid.open(), iOS native behavior aur cancel verify karo.

31. Accessibility [A 10, 11, 25, 39, 65] [U 1A, 1B, 1C, 6, 7, 17, 18, 20, 21]
   getMinTouchTarget() se iOS 44pt aur Android 48dp effective area. Clipping/overlap nahi. Text sab states mein ≥4.5:1, required non-text ≥3:1 actual composited surfaces par. allowFontScaling enabled rakho. Maximum font scaling, RTL, VoiceOver, TalkBack, names, roles, states, announcements, focus order, modal isolation aur restore test karo. Icon-only/ambiguous actions ko localized label do. Gesture ya color akela signal na ho. Swipe/long-press ka visible alternative do.
   Approved Reanimated/Gesture Handler aur shared motion presets use karo. Verified useReducedMotion() ya host adapter se OS preference follow karo. Haptics sirf approved transition par central adapter se ek baar. testID="[role]_[submodule]-[component]-[action/state]" interactive controls aur critical states par. Repeated targets unique, stable aur non-sensitive hon.

GATE 9 — LANGUAGES, TESTS AUR DELIVERY

32. EN aur HI [A 22, 61]
   _locales/[role]_[submodule]_{en,hi}.json, unique namespace, react-i18next useTranslation() aur t('namespace.KEY') milao. Generated merge, collisions, plurals, interpolation, UTF-8 without BOM aur mojibake scan karo. Eligible requests par central Accept-Language. Har screen, lazy tab, sheet, error, validation, toast, chart, accessibility label aur applicable export mein EN ↔ HI actual output jaancho. File presence proof nahi.

33. Tests aur mocks [A 7A, 7A.1, 17, 22, 24, 65, 67]
   33a. Fixed defect ka failing case aur regression rakho. Jest unit aur React Native Testing Library component tests co-located. Integration tests tests/ mein. Branch coverage custom hooks ≥80%, utilities ≥90%. Real test discovery verify karo. Jest 30 par --testPathPatterns. Skipped/weak assertions, snapshot-only, mount-only ya zero tests se PASS nahi.
   33b. Clean disposable copy mein tests/harness/bootstrap.ts, [Role][Submodule]Harness.tsx aur standalone tsc --noEmit chalao. Real host typecheck/build alag. Authorized isolation test mein leaf aur uski registration ko disposable copy se hata kar baaki host ki independence jaancho. Original untouched. Critical auth, CRUD aur permission flows ka Maestro suite mobile_e2e/frontend_{role}_e2e/{role}_{domain}/{domain}_{capability}/{role}_{submodule}.yaml mein, helpers local.
   33c. mocks/ ke comment-supporting source files mein first line "// MOCK_ONLY: Exclude from production backend integration", phir required headers. JSON ya anya comment-forbidden format mein invalid comment mat daalo. Jahan A 7A.1 ka every-file marker valid syntax se takraaye, SOURCE_CONFLICT darj karo; bina approved resolution ke compliance PASS mat bolo. Prefer approved comment-capable representation jab applicable ho. Single entity ka 1 synthetic record, list mein minimum representative records, max 5. Stress data tests mein generate karo. mocks/scenarios/[role]_[submodule].scenarios.ts rakho. Verified operations par MSW v2 setupServer sirf Jest/Node. Hermes mein setupWorker nahi. Dev adapter sirf __DEV__ && config.ENABLE_DEV_MOCKS === true. Release mein ENABLE_DEV_MOCKS = false. Import graph aur actual bundle mein mock leakage zero verify karo.
   33d. Actual feature adapter aur permitted transport boundary se method, query, headers, body aur visible result milao; test-only MSW result aur live backend result ko alag record karo. Har consumed field ka realistic synthetic case rakho. Applicable create/update/delete → fresh read test karo. Har test ka state, fixtures, QueryClient, handlers, timers aur subscriptions reset karo. Jahan applicable ho populated, empty, no match, denied, offline, timeout vs 504, 401 vs 403, 500, bad schema, validation, conflict, rate limit, out-of-order, duplicate write, 200 failure, 202 pending aur stale session alag test karo. Verified contract aur capability se applicability prove karo; genuinely inapplicable case ka reason do, missing evidence ko N/A mat bolo. Failure, denied, pending ya uncertain mutation scenarios mein success effects zero verify karo; populated aur confirmed successful mutations mein expected success effects sahi aur ek baar verify karo.
   33e. Ownership negative tests [P0] — verified owner ka valid request allowed ho. Har relevant test scope aur available interception point batao; host guard missing ho toh leaf se invented guarantee mat do aur gap khula rakho. Same prefix wala foreign GET, sibling dropdown, wrong method, dynamic/wrapped foreign call, unapproved redirect, missing permission aur old-session retry reject hon. Shared gateway ho toh wrong operation bhi test karo. Final transport par capture karke assert karo ki prohibited dispatch zero hain. Isolated tests mein real egress band, unhandled request FAIL. Unverified API ka fake route bana kar test mat dikhao. Test-only rejection attempts ko actual app violations se alag gino.

34. CI aur release [A 18, 19, 20, 21, 22, 23, 26, 27, 67, 68] [U 22]
   Actual repo se typecheck, lint, cycles, boundaries, naming, size, token AST, contrast, i18n, testID, stub parity, docs, secrets, SCA, tests, builds aur saare applicable Rule 22 checks chalao. Missing job record karo. Auth, payment, tenant routing, central network/storage/permission/config aur native build/signing par merge se pehle CODEOWNERS human review. Is gate se approved implementation mat roko.
   Simulation, emulator, device, live test API aur Maestro authored/parsed/executed alag. Missing runtime DEFERRED_TO_HOST_RUNTIME. Release ke same candidate par iOS/Android toolchain, signed builds, privacy disclosures, version/changelog, crash monitoring, protected Sentry source maps, storage migration, old links, staged rollout aur rollback verify karo. Signing secrets repo/PR build mein nahi. Approved OTA compatible JS/assets tak. Native changes ko full release chahiye.

GATE 10 — CURRENT UNIT KI FRESH JAANCH [P0]

• Last edit ke baad current files, untouched flows aur alternate branches phir kholo. Initial inventory, final diff aur tracker milao. Har scan hit ko defect, false positive ya unresolved with proof likho. Confirmed bug ka pattern poori current unit mein khojo. Safe fixes aur affected checks repeat karo. Running checks ka result lo.
• Mapping dono taraf milao. Har source requirement ko mobile placement/test ya documented gap/exclusion mile. Har mobile capability ka source ya explicit approval ho. Har operation ka owner ho. Unexplained missing, extra, duplicate ya wrong-role mapping par impacted gate FAIL.
• §4 ki independent allowlist ko _API declarations, services, hooks, imports, mock handlers aur actual captured operations se milao. Missing expected, unused, untested, unknown aur foreign operations alag report karo. Har branch ka proof chahiye. Sirf matching totals, grep ya green build kaafi nahi. Disallowed call FAIL. Unknown owner ya missing runtime evidence par affected integration open. Real call observe nahi hui toh sirf zero traffic se PASS nahi.
• §67D mein baseline → scope → types/schemas/config → API → hooks/state → components/screens → tests/docs → static → runtime. §67E mein static/device alag, §67F edge cases feature doc mein. §67G ki 3 tables do — requirement coverage, har in-scope leaf ka evidence, har rule/gate ka result. Dono Definition of Done milao.
• A ke original 14 Freeze Gates alag verify karo — 1 critical findings, 2 structure/WET, 3 tokens/accessibility, 4 inline styles/insets, 5 storage/upgrade, 6 routes/API owner, 7 feature doc, 8 queries/hooks, 9 forms, 10 thin screens, 11 write scope, 12 tenant/cache, 13 async states, 14 deliverables.
• Packaging par CONTRADICTION_CHECK, AUTHORITY_CHECK, MISSING_CONTRACT_CHECK aur HALLUCINATION_CHECK karo. INTEGRATION_GUIDE.md, RE_AUDIT_CHECKLIST_RESULT.md aur applicable mobile_e2e/ bundle root par stage karo. Actual archive inspect karo. Secrets, private inputs aur unrelated files exclude karo. Partial repair mobile-{role}-v{N}-PARTIAL-rbg{X}.zip, incomplete port mobile-{role}-v{N}-PARTIAL-port.zip. Final naam sirf Freeze Gate pass par. Review mein ZIP nahi. Bina actual artifact delivery claim nahi.

TRACKER AUR HAR UNIT KI CHAT CHECKLIST [P0]

• Start par 01–34 parent IDs banao. Har applicable A/U subrule, unnumbered P0, condition aur operation ko alag row/sub-ID do. Ek bug ek finding ID, duplicate references link karo. Har gate/pass ke baad checkpoint. RBG dashboard mein dependencies, fixed/open IDs, commands, results aur next action dikhao.
• §67C ke progress.json, work_units.json, checkpoint-log.md approved task directory mein feature aur final ZIP se bahar rakho. Secrets/PII nahi. Persistence unavailable toh sanitized checkpoint chat mein do. Resume par actual files, hashes aur tracker milao. First unverified step se chalo.
• ✅ PASS sirf actual proof. ❌ FAIL. ⚠️ NOT_RUN / BLOCKED / incomplete. — NOT_APPLICABLE with reason. Missing dependency N/A nahi. Preflight par PASS ya 8/8 prefill nahi. Pehle ka ❌ bachao, recheck ke baad hi Ab mein ✅. Unrun scan ka count NOT_CHECKED hai.
• Y = selected unique units. X = requested mode ke fully verified units. X + khule = Y. Ek baar gino. REVIEW_ONLY mein X sirf completed review ki ginti hai, fixed ya release-ready units ki nahi; open defects ka separate count dikhao. PORT_CREATE, REPAIR aur RELEASE mein har mode ke scope aur verification alag gino. Required verification pending toh X mat badhao. Resume par wahi Y. Split/reopen par count change justify karo. Unknown par ? aur reason.
• Sab units alag approval se verify hone ke baad hi poore scope ka read-only reconciliation karo. Stale proof par reopen karo aur naye writes ki approval lo.

HAR UNIT KE BAAD ISI CHAT MEIN YE FORMAT DO

**X/Y submodules finished.**
**Unit N (actual/path) — Mode — Kaam poora hua / Kaam abhi adhoora hai**

| ID / original rule | Checkpoint | Jaancha? | Pehle | Fix ya finding | Evidence (path, line, command/result) | Ab |
|---|---|---|---|---|---|---|
| [ID] | [ek shart] | [Haan/Nahi] | [status] | [actual action ya wajah] | [real proof] | [status] |

• Placeholders replace karo. Chat mein gate-wise Markdown rows dikhao, pehle se sahi aur N/A bhi. Code block, file link ya totals se rows replace nahi. Output limit par last shown aur next ID checkpoint karke wahi table resume karo.
• Saath mein 01 ki final mapping aur 06b ki actual operation rows dikhao. Pure UI-only leaf mein operations = 0 sirf independently verified hone par; agar contract missing ho toh count unknown aur gap khula rakho. Business operations ke unique IDs se needed, owner-verified, observed, untested, missing, unknown aur prohibited counts do. Source match aur runtime proof alag. Approved exclusions aur gaps reason ke saath gino. P0 error ko averages mein mat chhupao.
• Total rows = ✅ + ❌ + ⚠️ + —. Missing/duplicate rows, unique findings, fixes, changed files, requirements mapped/implemented/tested, theme failures aur risks do. Har claim ke saath revision, check, environment aur proof ho. SOURCE_VERIFIED, DEVICE_VERIFIED, RELEASE_READY aur archive alag claims hain. Partial ko complete mat bolo.

EXECUTION SPASHTATA AUR CHECKBOX CROSS-CHECK [P0]

• Ye Markdown checkboxes agent ka evidence-based working checklist hain; har chat interface mein clickable hona guaranteed nahi, aur click karna proof nahi hai. Shuru mein unchecked rakho. Sirf applicable condition ke exact source, executed command/result aur revision se proof milne par [x] lagao. Unchecked item ke saath FAIL, NOT_RUN, BLOCKED ya NOT_APPLICABLE + reason aur owner likho. Ek checkbox kai detailed rows ka replacement nahi. Missing dependency ko N/A mat banao.
• REVIEW_ONLY mein in checkboxes ko audit aur findings ke evidence se judge karo; source fixes, device validation ya release readiness ka claim nahi. PORT_CREATE / REPAIR mein unke authorized outputs aur applicable checks judge karo. RELEASE mein named candidate par release evidence chahiye. User ki di hui explicit approval ke andar RBG complete karo; nayi authority invent mat karo.
• Preflight pehle source aur user-approved mode/paths/hash record kare. Original A/U unavailable ho toh exact missing rulebook aur affected compliance unverified; independent safe work jaari rakho. References original rules par le jaate hain, ye short prompt unka substitute nahi hai.
• Scope list banana sirf current scope identify karne ke liye metadata-level inventory hai. Current leaf ke liye zaroori verified public contracts aur explicitly supplied web/backend dependencies read-only dekho; dusre unit ka audit ya business implementation shuru mat karo. Baseline freeze ka matlab observed evidence ko timestamp/revision ke saath record karna hai, missing business contract ko fabricated approval dena nahi.
• Browser, emulator ya device unavailable ho toh source, simulated, isolated harness, host, actual device aur live-backend claims alag rakho. Authorized test environment mein real backend integration maangi ho toh dev mocks off, final origin aur actual network dispatch verify karo; database proof tabhi jab test DB access aur DB inspection scope approved ho. Mock-only success ko live integration pass mat kaho. Agar unsupported ho toh gap likho.
• No destructive action without authority: production, real payment/customer messaging aur original project delete/reset mana; disposable-copy isolation sirf verified disposable target mein. Naya package, host/native/CI wiring ya Maestro path leaf se bahar ho toh separately approved scope mein install karo, warna delivery ke liye stage karo aur host integration open rakho.
• STATUS ARTH: Original Rule 7 ka VERIFIED / DERIVED / NOT_VERIFIED claim ke liye, aur Freeze Gate ka PASS / FAIL / NOT_RUN / BLOCKED / NOT_APPLICABLE check ke liye alag rakho. Har status ka scope aur proof likho; SOURCE_VERIFIED, DEVICE_VERIFIED aur RELEASE_READY alag hain. DEVICE_VERIFIED sirf tested build, platform aur scenarios ke liye; simulation se device proof nahi. RELEASE_READY ke liye sab applicable gates same candidate par pass. Approval ya successful test invent mat karo.

Har current unit ke liye, neeche ki har row ko 01–34 aur original A/U rule rows se link karo:

- [ ] C01 Mode, explicit scope, actual source revisions aur permitted writes record hue; missing inputs ka status diya.
- [ ] C02 Current unit ka verified mapping aur applicable web parity inventory, permissions, data aur unchanged features trace hue.
- [ ] C03 Required owner operations independently prove hue; foreign GET/lookup, wrong method, indirect calls aur unverified URLs reject/test hue; valid requests bhi test hue.
- [ ] C04 Screen/leaf, WET isolation, naming, docs trio, 22 sections, route/key config aur host signatures applicable scope mein jaanche gaye.
- [ ] C05 Contracts, response validation, field semantics, forms, session fences, cache scope aur real mutation lifecycle jaanche gaye.
- [ ] C06 Authorized/denied resource access, tenant isolation, secure storage, masking aur privacy ke applicable cases evidence se check hue.
- [ ] C07 Android/iOS native behavior, accessibility, 11 responsive widths, themes, EN/HI aur states ka actual executed/deferred evidence alag record hua.
- [ ] C08 Fixtures mock-only boundaries mein hain; tests, coverage, host integration, actual backend aur bundle proof alag-alag report hue.
- [ ] C09 Applicable Rule 22 CI checks, 14 Freeze Gates, dono DoD aur §67G ki teen tables current revision se reconcile hui.
- [ ] C10 Final inventory, original rules, diff, scan hits, relevant regression aur stale evidence rechecked; blockers, risks, tracker counts aur next-unit approval state sach ke saath report hue.

AGLE SUBMODULE SE PEHLE RUKO [P0]

• Current mode mein saare safe authorized kaam poore karo. Us mode ka required work ya evidence pending ho toh “Kaam abhi adhoora hai” dikhao. REVIEW_ONLY mein identified defect khula ho sakta hai jab uski investigation aur requested review complete ho; review completion ko defect fix se alag label karo. REVIEW_ONLY ka completed audit source repairs ya RELEASE ka proof nahi hai; findings khuli rahengi aur alag track hongi. Logs aur safe alternatives jaancho. Blocker, actual attempts, affected action aur required proof/decision do. Agla unit mat poochho. Same unit ke approved fixes par repeated permission mat maango.
• X = Y aur final reconciliation clear ho toh final table aur X/Y dekar khatam karo. Agla sawaal nahi.
• Current poora aur agla pending ho toh tracker mein next real ID/path aur “haan ka intezaar” save karo. ID ko X+1 mat maano. Poori table ke baad **X/Y submodules finished.** phir likho. Last line mein actual values bhar kar sirf yeh poochho aur ruko.

Kya main **Unit <agla ID> (<exact path>)** par **<requested mode>** shuru karun?

• Is specific sawaal ke baad user ki saaf “haan”, “NEXT” ya isi next unit ko shuru karne ke explicit nirdesh ka intezaar karo. Status request, khamoshi, broad prompt repeat ya current ka “continue” next approval nahi. Har naye unit par dono governing documents aur current scope phir verify karo.

[END — MOBILE]
