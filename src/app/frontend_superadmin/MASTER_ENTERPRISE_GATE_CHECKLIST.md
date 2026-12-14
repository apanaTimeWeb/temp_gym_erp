# MASTER ENTERPRISE FRONTEND AUDIT & REPAIR — additional eight-gate evidence checklist

Scope: Batch 01 / SH01; branch frontend_superadmin_fixes. Input source repair d44ff5839a894bea399d7cebc6d902650c13b0e6. User's December 13 2026 master rules supplement the original architecture and UX sources; original precedence, applicable backend V1, execution V2.11, and approved scope remain controlling. No silent waiver, no replacement of MASTER_RULE_REGISTRY.md or 14 existing freeze gates. This is an atomic-obligation operational index, not completed compliance. For every later batch duplicate applicable rows by leaf/file/interaction and attach exact paths/lines, verification method, commit, defect, repair, test output, and disposition. Split any further compound obligations into independently testable rows; do not claim full semantic coverage from this index alone. Use N/A only with documented evidence. No scope expansion without approval. 

Legend: NOT_VERIFIED = unchecked or insufficient evidence; VERIFIED_FAIL = observed violation at cited input; SOURCE_REPAIRED = code changed with source evidence, runtime still pending; BLOCKED_BY_SUPPLIED_SCOPE / CONTRACT_MISSING / DEFERRED_TO_HOST_RUNTIME per canonical rules. Only check [x] after appropriate evidence for the whole row. Check marks below are deliberately blank: no full rule-level pass is asserted. Original uploaded 5251 + 1430 lines retrieved; full clause-by-clause applicability still open. Repository instruction copies and workflow paths discovered; equivalence and complete semantic review not certified.

## Gate 1: Live backend / API integrity

| Check | ID | Requirement | Status / evidence |
|---|---|---|---|
| [ ] | G1.001 | All production queries use real backend via apiFetch<T> | NOT_VERIFIED |
| [ ] | G1.002 | All production mutations use real backend via apiFetch<T> | NOT_VERIFIED |
| [ ] | G1.003 | No hardcoded fake data in API/hooks/components/state | VERIFIED_FAIL: SuperadminPlatformShellNavigationHeader.tsx DEFAULT_SUPERADMIN_HEADER_NOTIFICATIONS (baseline 1d9cb6f); P0; separate B03 scope |
| [ ] | G1.004 | No fabricated fallback identity or data | PARTIAL — source demo service rejects unknown roles; no fallback Admin; production issuance guarded; other consumers pending |
| [ ] | G1.005 | No API error or success:false silently returning fake data | PARTIAL — explicit mock failure envelopes for selected missing records/invalid shift requests; other legacy dev mutation branches and production caller review open |
| [ ] | G1.006 | Demo flag production default false | STATIC_SOURCE — env demo default false, api.ts dev-only explicit opt-in; direct dispatcher/session production guards added in 1a6e891/3d73bb3; no production bundle/runtime certification |
| [ ] | G1.007 | No dead/unused mock code in production bundles | SOURCE_REPAIRED for central api.ts static fixture import; verify production JS bundles and other imports; NOT_VERIFIED |
| [ ] | G1.008 | Canonical per-submodule URL config file path | NOT_VERIFIED |
| [ ] | G1.009 | URL config exports only ROUTES and API as const | NOT_VERIFIED |
| [ ] | G1.010 | No hardcoded API route strings in feature source | NOT_VERIFIED |
| [ ] | G1.011 | No hardcoded frontend role routes in components/hooks/API/not-found | NOT_VERIFIED |
| [ ] | G1.012 | Discriminated ApiResponse success/failure envelope | PARTIAL — B02 discriminated host envelope schema compiled in CI 49145075386; canonical response regression authored, not run |
| [ ] | G1.013 | requestId/statusCode/errorCode/validationErrors fields | SOURCE_REPAIRED — api.ts validates requestId and failure status/error/validation fields; runtime pending |
| [ ] | G1.014 | Zod runtime validation at boundaries | PARTIAL_B02 — schema and typed forwarding compile; actual backend contract/runtime deferred; legacy shared fixture validation open |
| [ ] | G1.015 | Generated OpenAPI contracts isolated from domain/UI models | NOT_VERIFIED |
| [ ] | G1.016 | No feature raw fetch/axios | NOT_VERIFIED |
| [ ] | G1.017 | Use StatusCodes for HTTP numbers | NOT_VERIFIED |
| [ ] | G1.018 | fetchEntities and fetchEntityById naming | NOT_VERIFIED |
| [ ] | G1.019 | create/update/delete entity naming | NOT_VERIFIED |
| [ ] | G1.020 | exportEntityReport naming | NOT_VERIFIED |
| [ ] | G1.021 | Page -> Main -> Hooks -> API/Store | NOT_VERIFIED |
| [ ] | G1.022 | Components never directly invoke API | VERIFIED_FAIL: Header.tsx mark-all-read local state only; contract and B03 scope pending |
| [ ] | G1.023 | All visible buttons perform real actions | NOT_VERIFIED |
| [ ] | G1.024 | Filters/sort/pagination query actual backend | NOT_VERIFIED |
| [ ] | G1.025 | Exports and modal interactions functional | NOT_VERIFIED |
| [ ] | G1.026 | No no-op or console-only handlers | NOT_VERIFIED |
| [ ] | G1.027 | No feature eviction; complete unfinished behavior | NOT_VERIFIED |
| [ ] | G1.028 | All POST/PUT/PATCH/DELETE functions accept idempotencyKey | NOT_VERIFIED |
| [ ] | G1.029 | Idempotency-Key UUIDv4 header | NOT_VERIFIED |
| [ ] | G1.030 | Key generated once per confirmed intent using useRef | NOT_VERIFIED |
| [ ] | G1.031 | Retry reuses key; new intent gets new key | NOT_VERIFIED |
| [ ] | G1.032 | Destructive/financial/permission mutation no permanent optimistic retention | NOT_VERIFIED |
| [ ] | G1.033 | Authoritative res.data reconciliation | NOT_VERIFIED |
| [ ] | G1.034 | invalidateQueries after mutation | NOT_VERIFIED |

## Gate 2: Structure / isolation / portability

| Check | ID | Requirement | Status / evidence |
|---|---|---|---|
| [ ] | G2.001 | Four-tier src/app/frontend_role/role_domain/domain_capability hierarchy | NOT_VERIFIED |
| [ ] | G2.002 | All folders snake_case | NOT_VERIFIED |
| [ ] | G2.003 | No PascalCase or camelCase directories | NOT_VERIFIED |
| [ ] | G2.004 | No Next route groups | NOT_VERIFIED |
| [ ] | G2.005 | No duplicate or parallel route trees | NOT_VERIFIED |
| [ ] | G2.006 | Domain depth exactly one capability level | NOT_VERIFIED |
| [ ] | G2.007 | Modal/drawer/step source inside components | NOT_VERIFIED |
| [ ] | G2.008 | No conjoined-twin *_and_* domains | NOT_VERIFIED |
| [ ] | G2.009 | No buzzword/junk-drawer domains (*_operations, *_management, *_general, *_facilities, *_resources, *_engagement, *_insights, *_workspace, *_portal, *_hub, *_misc, *_data) | NOT_VERIFIED |
| [ ] | G2.010 | No action nano-module add/edit leaves | NOT_VERIFIED |
| [ ] | G2.011 | Create/edit owned by parent capability | NOT_VERIFIED |
| [ ] | G2.012 | Goldilocks target 5–20 executable files; <3 forbidden; >25 split/promote after qualification | NOT_VERIFIED |
| [ ] | G2.013 | Clear self-evident Title Case sidebar labels | NOT_VERIFIED |
| [ ] | G2.014 | Domain root limited to layout/page/docs/capability folders | NOT_VERIFIED |
| [ ] | G2.015 | No domain-root loose components/hooks/api/utils | NOT_VERIFIED |
| [ ] | G2.016 | Capability root limited to route files, URL config, host stub and doc trio (owned source directories per canonical architecture) | NOT_VERIFIED |
| [ ] | G2.017 | No cross-submodule business imports | NOT_VERIFIED |
| [ ] | G2.018 | No cross-role business imports | NOT_VERIFIED |
| [ ] | G2.019 | Cross-links only URLs/query parameters | NOT_VERIFIED |
| [ ] | G2.020 | No shared/common/role_components business buckets | NOT_VERIFIED |
| [ ] | G2.021 | Global UI primitives zero-business; business formatters/badges module-local | NOT_VERIFIED |
| [ ] | G2.022 | Navigation imports ROUTES only, not API/hooks/stores | NOT_VERIFIED |
| [ ] | G2.023 | No barrel/facade/public_api exports | NOT_VERIFIED |
| [ ] | G2.024 | Only absolute @/ handwritten imports including tests | NOT_VERIFIED |
| [ ] | G2.025 | Features doc all 22 canonical sections | NOT_VERIFIED |
| [ ] | G2.026 | Features section 20 Run/Test Harness | NOT_VERIFIED |
| [ ] | G2.027 | Features section 21 Portability | NOT_VERIFIED |
| [ ] | G2.028 | Features document actual endpoints, server RBAC, PII data table; no TBD/filler | NOT_VERIFIED |
| [ ] | G2.029 | Forbidden doc accurate | NOT_VERIFIED |
| [ ] | G2.030 | Theme contract doc accurate | NOT_VERIFIED |
| [ ] | G2.031 | Host-stubs.d.ts present | VERIFIED_INTEGRATION_AT_2e69e89 — actual ordinary TypeScript PASS after restoring all four session-event exports; standalone compilation not independently verified |
| [ ] | G2.032 | At most seven approved external host infrastructure contracts | NOT_VERIFIED |

## Gate 3: Naming / size / quality / packages

| Check | ID | Requirement | Status / evidence |
|---|---|---|---|
| [ ] | G3.001 | Component [Role][Submodule][Name].tsx naming and PascalCase | NOT_VERIFIED |
| [ ] | G3.002 | Component suffix naming and one primary component per file | NOT_VERIFIED |
| [ ] | G3.003 | No anti-double-prefix names | NOT_VERIFIED |
| [ ] | G3.004 | Hook use[Role][Submodule][Name].ts naming | NOT_VERIFIED |
| [ ] | G3.005 | Store use[Role][Submodule]Store.ts naming | NOT_VERIFIED |
| [ ] | G3.006 | API/types/schemas/constants/query_keys canonical dotted naming | NOT_VERIFIED |
| [ ] | G3.007 | No generic filenames or disallowed abbreviations | NOT_VERIFIED |
| [ ] | G3.008 | Linux case-sensitive import resolution | NOT_VERIFIED |
| [ ] | G3.009 | React component <=300 lines | NOT_VERIFIED |
| [ ] | G3.010 | Split >3 visual sections | NOT_VERIFIED |
| [ ] | G3.011 | Custom hook <=150 lines | NOT_VERIFIED |
| [ ] | G3.012 | Utility/formatter <=120 lines | NOT_VERIFIED |
| [ ] | G3.013 | Zustand store <=180 lines | NOT_VERIFIED |
| [ ] | G3.014 | Zod schema/type <=200 lines | NOT_VERIFIED |
| [ ] | G3.015 | API file <=200 lines | NOT_VERIFIED |
| [ ] | G3.016 | No any or as any | STATIC_PASS_SHARED_AT_59ba371 — zero shared/Auth/role-entry lint errors; repository-wide feature lint 366 errors |
| [ ] | G3.017 | No @ts-ignore/@ts-nocheck | NOT_VERIFIED |
| [ ] | G3.018 | Type-only imports and verbatimModuleSyntax | BLOCKED_BY_SUPPLIED_SCOPE — shared type-only imports verified clean in combined strict diagnostic; remaining feature-owner imports and root verbatimModuleSyntax migration open |
| [ ] | G3.019 | strictNullChecks enabled | STATIC_PASS_AT_59ba371 — ordinary strict TypeScript passed; strictNullChecks inherited |
| [ ] | G3.020 | noUncheckedIndexedAccess enabled | BLOCKED_BY_SUPPLIED_SCOPE — combined strict diagnostic 200 remaining errors, zero shared/Auth source diagnostics; root noUncheckedIndexedAccess migration requires remaining owner repairs |
| [ ] | G3.021 | No inline string-union props; named types | NOT_VERIFIED |
| [ ] | G3.022 | Static UI enums/options in constants | PARTIAL — existing owner status registries used for trainer progress/session/leave and Superadmin tenant/coupon/backup/migration states; global audit open |
| [ ] | G3.023 | No server entities in constants | NOT_VERIFIED |
| [ ] | G3.024 | No magic strings/numbers in logic | NOT_VERIFIED |
| [ ] | G3.025 | No console.log/error/warn; use logger | NOT_VERIFIED |
| [ ] | G3.026 | No component prop spreading except HTML primitives | NOT_VERIFIED |
| [ ] | G3.027 | No index keys for dynamic lists | NOT_VERIFIED |
| [ ] | G3.028 | on* callbacks / handle* event handlers | NOT_VERIFIED |
| [ ] | G3.029 | No 3+ nested JSX ternaries; early return | NOT_VERIFIED |
| [ ] | G3.030 | Strict ESLint import order | NOT_VERIFIED |
| [ ] | G3.031 | Component RESPONSIBILITY header | NOT_VERIFIED |
| [ ] | G3.032 | Hook/store DATA FLOW header | NOT_VERIFIED |
| [ ] | G3.033 | Complex units have JSDoc | NOT_VERIFIED |
| [ ] | G3.034 | useEffect dependency audit comments | NOT_VERIFIED |
| [ ] | G3.035 | npm manager and lockfile | NOT_VERIFIED |
| [ ] | G3.036 | Approved stack and versions: Next.js, Tailwind v4, TanStack Query v5, Zustand v5, RHF v7 + Zod | NOT_VERIFIED |
| [ ] | G3.037 | Approved libraries: lucide-react, sonner, react-apexcharts, date-fns, next-intl, next-themes, http-status-codes, @tanstack/react-virtual | NOT_VERIFIED |
| [ ] | G3.038 | Vitest + RTL, Playwright | NOT_VERIFIED |
| [ ] | G3.039 | Forbidden packages: recharts/chart.js/moment/dayjs/formik/yup/joi/redux/jotai/axios/ky/react-hot-toast/i18next | NOT_VERIFIED |

## Gate 4: State / Next boundaries / forms

| Check | ID | Requirement | Status / evidence |
|---|---|---|---|
| [ ] | G4.001 | TanStack Query v5 isPending for mutations | NOT_VERIFIED |
| [ ] | G4.002 | gcTime and placeholderData:keepPreviousData patterns | NOT_VERIFIED |
| [ ] | G4.003 | No v4 mutation isLoading or useQuery callbacks | NOT_VERIFIED |
| [ ] | G4.004 | Query key factory canonical location/name | NOT_VERIFIED |
| [ ] | G4.005 | QueryTenantScope tenant/branch/user scoped | NOT_VERIFIED |
| [ ] | G4.006 | Resource identifiers distinguish entity caches | NOT_VERIFIED |
| [ ] | G4.007 | Zustand transient UI only; no API data in Zustand/Context | NOT_VERIFIED |
| [ ] | G4.008 | Single primary store preferred; derived single owner; acyclic state | NOT_VERIFIED |
| [ ] | G4.009 | List filters/search/page URL sync | NOT_VERIFIED |
| [ ] | G4.010 | URL params explicitly passed to API | NOT_VERIFIED |
| [ ] | G4.011 | Logout queryClient.clear and store reset | SOURCE_REPAIRED — actual server logout, cache cancel/clear and retry; feature-store reset and live revocation unverified |
| [ ] | G4.012 | 401 expiry queryClient.clear and store reset | SOURCE_REPAIRED — same-origin apiFetch 401 signals QueryProvider; store reset and refresh contract still open |
| [ ] | G4.013 | Tenant/branch switch queryClient.clear and store reset | NOT_VERIFIED |
| [ ] | G4.014 | page/layout server by default | NOT_VERIFIED |
| [ ] | G4.015 | use client only interactive boundaries | NOT_VERIFIED |
| [ ] | G4.016 | loading.tsx layout skeleton | NOT_VERIFIED |
| [ ] | G4.017 | error.tsx retry/reset and nontechnical error | NOT_VERIFIED |
| [ ] | G4.018 | Section Error Boundaries | NOT_VERIFIED |
| [ ] | G4.019 | not-found.tsx branded and route config | NOT_VERIFIED |
| [ ] | G4.020 | Top progress bar nextjs-toploader | NOT_VERIFIED |
| [ ] | G4.021 | Forms >2 inputs use RHF v7 + Zod resolver | NOT_VERIFIED |
| [ ] | G4.022 | isSubmitting disables submit | NOT_VERIFIED |
| [ ] | G4.023 | Server 400 validationErrors map inline | NOT_VERIFIED |
| [ ] | G4.024 | aria-invalid/aria-describedby | NOT_VERIFIED |
| [ ] | G4.025 | setError root form errors | NOT_VERIFIED |
| [ ] | G4.026 | Password Eye toggle | NOT_VERIFIED |
| [ ] | G4.027 | Numeric min/max/step + Zod | NOT_VERIFIED |
| [ ] | G4.028 | File MIME/extension/size validation | NOT_VERIFIED |
| [ ] | G4.029 | File upload progress | NOT_VERIFIED |
| [ ] | G4.030 | 3+ field forms/wizards/modals unsaved changes guard | PARTIAL_B02 — missing ConfirmProvider now denies dirty-route navigation locally; fragment-only navigation preserved; arbitrary programmatic/history traversal and all caller integration not established |
| [ ] | G4.031 | beforeunload and in-app interception | NOT_VERIFIED |
| [ ] | G4.032 | No window.alert or window.confirm | NOT_VERIFIED |
| [ ] | G4.033 | Destructive/financial useConfirm modal | NOT_VERIFIED |
| [ ] | G4.034 | Irreversible Type-to-Confirm | NOT_VERIFIED |
| [ ] | G4.035 | Complex financial Confirmation Drawer | NOT_VERIFIED |

## Gate 5: Security / privacy / realtime

| Check | ID | Requirement | Status / evidence |
|---|---|---|---|
| [ ] | G5.001 | usePermissions UI only, never server authorization proof | BLOCKED_BY_MISSING_CONTRACT — verified source usePermissions denies unverified grants; no authoritative current-user capabilities supplied; legitimate access not certified |
| [ ] | G5.002 | Server RBAC documented | NOT_VERIFIED |
| [ ] | G5.003 | 401/403 safely handled | NOT_VERIFIED |
| [ ] | G5.004 | Role-masked optional fields handled | NOT_VERIFIED |
| [ ] | G5.005 | Central credentials include | NOT_VERIFIED |
| [ ] | G5.006 | Central X-CSRF-Token | NOT_VERIFIED — CSRF token name/issuance/rotation contract not supplied; no invented header value |
| [ ] | G5.007 | Central Accept-Language | SOURCE_REPAIRED — central apiFetch defaults Accept-Language to active EN/HI deployment locale and preserves explicit caller header; authored regression not executed |
| [ ] | G5.008 | Central x-tenant-id and explicit global opt-out | NOT_VERIFIED — tenant scope header contract and authorized global opt-out not supplied |
| [ ] | G5.009 | Single-flight 401 refresh | NOT_VERIFIED — server refresh/CSRF rotation semantics require verified host contract |
| [ ] | G5.010 | No feature router.push login | NOT_VERIFIED |
| [ ] | G5.011 | No private secrets in NEXT_PUBLIC or client bundle | NOT_VERIFIED |
| [ ] | G5.012 | process.env only centralized Zod env config | PARTIAL_B02 — optional WS environment URL safely parsed and protocol/credential checked; global environment ownership audit pending |
| [ ] | G5.013 | No direct component localStorage/sessionStorage/document.cookie | NOT_VERIFIED |
| [ ] | G5.014 | No persisted business entities in localStorage | NOT_VERIFIED |
| [ ] | G5.015 | Versioned UI preferences useLocalStorage only | NOT_VERIFIED |
| [ ] | G5.016 | List phone/email/IDs masked by maskSensitiveData | NOT_VERIFIED |
| [ ] | G5.017 | No PII or finance telemetry/analytics | NOT_VERIFIED |
| [ ] | G5.018 | No copying OTP/password/token/full Aadhaar/card/bank numbers | NOT_VERIFIED |
| [ ] | G5.019 | productionBrowserSourceMaps false | SOURCE_REPAIRED — next.config.ts productionBrowserSourceMaps false; build inspection pending |
| [ ] | G5.020 | CSP | PARTIAL — next.config.ts frame-ancestors/base-uri policy only; full script/connect CSP inventory missing |
| [ ] | G5.021 | X-Frame-Options DENY | SOURCE_REPAIRED — DENY configured; physical headers pending |
| [ ] | G5.022 | X-Content-Type-Options nosniff | SOURCE_REPAIRED — nosniff configured; physical headers pending |
| [ ] | G5.023 | Referrer-Policy | SOURCE_REPAIRED — strict-origin-when-cross-origin configured; physical headers pending |
| [ ] | G5.024 | CODEOWNERS auth/api/permissions/payments | NOT_VERIFIED |
| [ ] | G5.025 | npm audit --audit-level=high | NOT_VERIFIED |
| [ ] | G5.026 | Secret scan | NOT_VERIFIED |
| [ ] | G5.027 | Realtime through @/lib/socket and useSocketEvent | BLOCKED_BY_MISSING_CONTRACT — direct role socket session invalidation implemented; ambient host exports restored from actual source; centralized socket contract absent |
| [ ] | G5.028 | WebSocket transport only | SOURCE_B02 — websocket-only configured transport retained; session invalidation stops connection and delivery; actual connection not executed |
| [ ] | G5.029 | Unmount cleanup | NOT_VERIFIED |
| [ ] | G5.030 | Hybrid REST recovery | NOT_VERIFIED |
| [ ] | G5.031 | No new WebSocket or io in UI | NOT_VERIFIED |
| [ ] | G5.032 | Feature flags useFeatureFlag, not NEXT_PUBLIC in JSX | NOT_VERIFIED |
| [ ] | G5.033 | Full data export Superadmin/top-level Admin only | NOT_VERIFIED |
| [ ] | G5.034 | 202 async export + ZIP/CSV notice | NOT_VERIFIED |
| [ ] | G5.035 | WebSocket/poll completion, no sync stream spinner | NOT_VERIFIED |

## Gate 6: Feedback / formatting / tables / performance

| Check | ID | Requirement | Status / evidence |
|---|---|---|---|
| [ ] | G6.001 | Domain errors plain-text res.message; no dangerouslySetInnerHTML | NOT_VERIFIED |
| [ ] | G6.002 | Network/timeout/JS i18n errors fallback; no raw stack/message | NOT_VERIFIED |
| [ ] | G6.003 | Stable id for every toast | NOT_VERIFIED |
| [ ] | G6.004 | Async button Loader2 with reduced motion | NOT_VERIFIED |
| [ ] | G6.005 | Disabled/min-width/visible async label stability | NOT_VERIFIED |
| [ ] | G6.006 | displayValue for all nullable or empty fields; preserve 0/false | SOURCE_REPAIRED — host display_value.ts blank/whitespace/null fallback, zero/false preserved; other consumers pending |
| [ ] | G6.007 | UTC ISO 8601 API boundary | NOT_VERIFIED |
| [ ] | G6.008 | date-fns localized display; no raw new Date in JSX | NOT_VERIFIED |
| [ ] | G6.009 | Module-local currency formatter minorUnits/currency/locale | NOT_VERIFIED |
| [ ] | G6.010 | Intl.NumberFormat Indian grouping and INR KPI L/Cr | NOT_VERIFIED |
| [ ] | G6.011 | Percent one decimal and negative danger-text | NOT_VERIFIED |
| [ ] | G6.012 | No raw toFixed or hardcoded currency glyphs in JSX | NOT_VERIFIED |
| [ ] | G6.013 | Header/cell/colSpan match | NOT_VERIFIED |
| [ ] | G6.014 | Column widths ID/name/badge/date/amount/action and right-aligned amount | NOT_VERIFIED |
| [ ] | G6.015 | Sort icons ArrowUpDown/Up/Down | NOT_VERIFIED |
| [ ] | G6.016 | Clickable rows keyboard Enter/Space + cursor | NOT_VERIFIED |
| [ ] | G6.017 | Nested actions stopPropagation | NOT_VERIFIED |
| [ ] | G6.018 | Mobile row actions always visible | NOT_VERIFIED |
| [ ] | G6.019 | Filter dropdown auto-close | NOT_VERIFIED |
| [ ] | G6.020 | Multi-medium proof uses radio controls | NOT_VERIFIED |
| [ ] | G6.021 | >20 or async options searchable combobox | NOT_VERIFIED |
| [ ] | G6.022 | Filterable KPI active ring/filter/reset | NOT_VERIFIED |
| [ ] | G6.023 | Dedicated EmptyState component | NOT_VERIFIED |
| [ ] | G6.024 | Search/filter debounce >=300ms | NOT_VERIFIED |
| [ ] | G6.025 | Server pagination/sort/filter large datasets | NOT_VERIFIED |
| [ ] | G6.026 | Virtualize >50 unpaginated rows | NOT_VERIFIED |
| [ ] | G6.027 | next/image no raw img | NOT_VERIFIED |
| [ ] | G6.028 | next/font/google Inter and lazy localized fonts | NOT_VERIFIED |
| [ ] | G6.029 | next/dynamic heavy charts/editors/PDF | NOT_VERIFIED |
| [ ] | G6.030 | No blind memo/useMemo/useCallback | NOT_VERIFIED |
| [ ] | G6.031 | Skeleton min-width/min-height | SOURCE_B02 — responsive loading skeleton bounded width and mobile padding; browser measurements deferred |
| [ ] | G6.032 | CLS <0.1 | NOT_VERIFIED |
| [ ] | G6.033 | Route JS <200KB gzip | NOT_VERIFIED |
| [ ] | G6.034 | First load <500KB | NOT_VERIFIED |
| [ ] | G6.035 | LCP <2.5s | NOT_VERIFIED |
| [ ] | G6.036 | INP <200ms | NOT_VERIFIED |

## Gate 7: Design / motion / accessibility / responsiveness

| Check | ID | Requirement | Status / evidence |
|---|---|---|---|
| [ ] | G7.001 | Preserve approved existing palette | NOT_VERIFIED |
| [ ] | G7.002 | No JSX hardcoded hex/rgb | Observed source concern in Header/Profile; B03/shared theme scope pending; no runtime pass |
| [ ] | G7.003 | No arbitrary CSS var brackets / arbitrary text sizes/durations | Observed source concern in Header/Profile; B03/shared theme scope pending; no runtime pass |
| [ ] | G7.004 | No opacity modifiers for semantic status colors | Observed source concern in Header/Profile; B03/shared theme scope pending; no runtime pass |
| [ ] | G7.005 | No inline style object | NOT_VERIFIED |
| [ ] | G7.006 | globals.css root/dark/theme inline symmetry | NOT_VERIFIED |
| [ ] | G7.007 | Semantic fill paired text-on tokens | NOT_VERIFIED |
| [ ] | G7.008 | text-text-primary vs text-primary-text vs text-primary correct | NOT_VERIFIED |
| [ ] | G7.009 | border-border-input vs border-border correct | NOT_VERIFIED |
| [ ] | G7.010 | Payment/social/chart tokens | NOT_VERIFIED |
| [ ] | G7.011 | Z-index scale z10/20/30/40/50 and overlay/dialog/popover tokens | NOT_VERIFIED |
| [ ] | G7.012 | No ERP hero gradients | Observed source concern in Header/Profile; B03/shared theme scope pending; no runtime pass |
| [ ] | G7.013 | Lucide uniform size18 stroke2 | NOT_VERIFIED |
| [ ] | G7.014 | ApexCharts only | NOT_VERIFIED |
| [ ] | G7.015 | All animation/transition/motion transform motion-safe | NOT_VERIFIED |
| [ ] | G7.016 | Token motion durations | SOURCE_REPAIRED — global duration utilities; feature use and browser pending |
| [ ] | G7.017 | Global prefers-reduced-motion rule | NOT_VERIFIED |
| [ ] | G7.018 | Print CSS / PrintableWrapper hide chrome black on white | NOT_VERIFIED |
| [ ] | G7.019 | Persistent alert banners | NOT_VERIFIED |
| [ ] | G7.020 | Compact32 / comfortable48 density toggle | NOT_VERIFIED |
| [ ] | G7.021 | Keyboard shortcuts Ctrl+K/Esc/Ctrl+S/? with touch alternatives | NOT_VERIFIED |
| [ ] | G7.022 | Context menu mirrored in ellipsis | NOT_VERIFIED |
| [ ] | G7.023 | Disabled vs readonly styling | NOT_VERIFIED |
| [ ] | G7.024 | Critical content not lost to truncation | NOT_VERIFIED |
| [ ] | G7.025 | Text contrast >=4.5:1 | NOT_VERIFIED |
| [ ] | G7.026 | UI/border contrast >=3:1 | NOT_VERIFIED |
| [ ] | G7.027 | Focus-visible ring | SOURCE_B02 — semantic focus controls compiled and layout lint clean at 1ea7e99; physical focus deferred |
| [ ] | G7.028 | Focus not obscured | NOT_VERIFIED |
| [ ] | G7.029 | Touch targets >=44x44 project target | SOURCE_B02 — layout recovery controls min-h-11/min-w-11/max-w-full; physical verification deferred |
| [ ] | G7.030 | Dialog/drawer focus trap | SOURCE_B02 — topmost owner focus and scroll lock stack added; nested-dialog regression authored; host confirmation overlay is separate scope |
| [ ] | G7.031 | Escape close and focus restoration | SOURCE_B02 — topmost Escape and connected focus restoration; authored regressions not executed |
| [ ] | G7.032 | Icon controls aria-label | NOT_VERIFIED |
| [ ] | G7.033 | aria-live polite or role alert | NOT_VERIFIED |
| [ ] | G7.034 | Status not color-only | NOT_VERIFIED |
| [ ] | G7.035 | axe-core clean | CI run 49098254301: shared axe positive-control test PASS; browser WCAG checks still NOT VERIFIED |
| [ ] | G7.036 | 320px viewport browser check | NOT_VERIFIED |
| [ ] | G7.037 | 375px viewport browser check | NOT_VERIFIED |
| [ ] | G7.038 | 425px viewport browser check | NOT_VERIFIED |
| [ ] | G7.039 | 768px viewport browser check | NOT_VERIFIED |
| [ ] | G7.040 | 1024px viewport browser check | NOT_VERIFIED |
| [ ] | G7.041 | 1440px viewport browser check | NOT_VERIFIED |
| [ ] | G7.042 | 1920px viewport browser check | NOT_VERIFIED |
| [ ] | G7.043 | 200% zoom | NOT_VERIFIED |
| [ ] | G7.044 | 2x text expansion | NOT_VERIFIED |
| [ ] | G7.045 | No window horizontal overflow | NOT_VERIFIED |
| [ ] | G7.046 | Responsive wrapping filter/action bars | NOT_VERIFIED |
| [ ] | G7.047 | <768px card-stack or sticky-column table per matrix | NOT_VERIFIED |
| [ ] | G7.048 | Mobile sidebar scroll-lock and focus trap | NOT_VERIFIED |

## Gate 8: Localization / test / CI

| Check | ID | Requirement | Status / evidence |
|---|---|---|---|
| [ ] | G8.001 | Co-located en locale JSON | NOT_VERIFIED |
| [ ] | G8.002 | Co-located active hi locale JSON | NOT_VERIFIED |
| [ ] | G8.003 | Unique role_submodule namespace | PARTIAL — registered EN/HI checks pass; shared theme control bilingual; full owner namespace and ICU review open |
| [ ] | G8.004 | i18n:merge collision-free | STATIC_PASS_AT_59ba371 — EN 142 registered sources zero collisions; separate HI companion diagnostic passed |
| [ ] | G8.005 | No hardcoded user-facing English JSX except plain backend message | NOT_VERIFIED |
| [ ] | G8.006 | Locale-aware dates/numbers/plurals | NOT_VERIFIED |
| [ ] | G8.007 | RTL logical CSS ms/ps etc | NOT_VERIFIED |
| [ ] | G8.008 | Co-located Vitest + RTL behavioral tests | CI run 49098254301: 29 shared-host tests PASS; full suite 4594 passed / 89 failed; whole rule NOT VERIFIED |
| [ ] | G8.009 | Loading / empty / error behavior | NOT_VERIFIED |
| [ ] | G8.010 | Filter/sort/pagination behavior | NOT_VERIFIED |
| [ ] | G8.011 | Validation and submission behavior | NOT_VERIFIED |
| [ ] | G8.012 | No vacuous true assertions | NOT_VERIFIED |
| [ ] | G8.013 | Accessible selectors before test IDs | NOT_VERIFIED |
| [ ] | G8.014 | Canonical test ID pattern | NOT_VERIFIED |
| [ ] | G8.015 | Mirrored playwright_E2E/frontend_role_e2e/role_domain/domain_capability | NOT_VERIFIED |
| [ ] | G8.016 | Live login/session flow | NOT_VERIFIED |
| [ ] | G8.017 | Live 401/403 RBAC flow | NOT_VERIFIED |
| [ ] | G8.018 | Live CRUD flow | NOT_VERIFIED |
| [ ] | G8.019 | Type-to-Confirm E2E | NOT_VERIFIED |
| [ ] | G8.020 | Billing/payment E2E | NOT_VERIFIED |
| [ ] | G8.021 | Export E2E | NOT_VERIFIED |
| [ ] | G8.022 | npx tsc --noEmit zero errors | STATIC_PASS_ORDINARY_AT_2e69e89 — actual CI 49228281321 ordinary tsc PASS; all three previous TS2305 errors resolved; strict diagnostic FAIL, detailed log pending |
| [ ] | G8.023 | ESLint boundaries | FAIL_GLOBAL_AT_4ff12ef — 365 errors/843 warnings, zero B02 lint diagnostics; newer ESLint step still running |
| [ ] | G8.024 | ESLint no-explicit-any/no-console/ban-ts-comment | STATIC_PASS_B02_AT_4ff12ef — zero owner errors/warnings; 2e69e89 lint pending |
| [ ] | G8.025 | Prettier verification | NOT_VERIFIED |
| [ ] | G8.026 | npm run i18n:merge | STATIC_PASS_AT_2e69e89 — actual EN/HI locale checks passed |
| [ ] | G8.027 | npm run build | CI 49098254301 compiled then failed typecheck; rerun after type repairs pending |
| [ ] | G8.028 | Route JS <200KB gzip and first load <500KB verified | NOT_VERIFIED |
| [ ] | G8.029 | npm audit --audit-level=high | STATIC_PASS_AT_4ff12ef — audit 0 vulnerabilities; newer resolver PASS, committed-lock audit pending |
| [ ] | G8.030 | Gitleaks secret scan | NOT_VERIFIED |

## Cross-document gate and test evidence

- Existing registry: MASTER_RULE_REGISTRY.md, 507 source-span entries, not 507 verified passes. Keep exact original line ranges and underlying canonical rule IDs.
- Existing tracker: MASTER_BATCH_TRACKER.md, B01 still IN_PROGRESS; B02–B37 unchanged.
- Original architecture and design Definitions of Done and all 14 delivery gates: NOT_VERIFIED for closure. Applicable backend contract obligations and V2.11 execution requirements not certified.
- Source repair: HeaderProfile uses displayValue for missing identity fields and unknown presence; corresponding identity regression authored; NOT_EXECUTED. Shared hook still fails closed and no authoritative capability grant is available.
- P0 notification mock + local-only interaction logged; not repaired outside SH01. Do not replace with fake empty success; obtain verified contract and implement in approved owning scope.
- Runtime: local git clone failed DNS; no full checkout, dependencies, live backend or browser verification. Typecheck, lint, build, tests, security scans and responsive evidence DEFERRED_TO_HOST_RUNTIME. Do not report PASS. No final ZIP or formal batch/RBG closure.
- User's 44px project touch target is stricter than WCAG 2.2 AA minimum criterion 2.5.8; retain stricter target. Resolve conflicting normative rules using precedence, not silent exceptions.

Total additional indexed checklist rows: 289; original 507 span index remains separate; overlap is intentional, not a unique rule count.


### B01 consolidated reconciliation (a97d8e7)

23 checklist rows updated with partial source evidence; no checked complete rows. Both source commits c35c556 and a97d8e7 are on the same approved branch. Every remaining original ARCH/UX/8-gate obligation requires actual individual evidence; 796 combined index rows are not unique or verified rules. Runtime checks cannot be marked passed until actual commands run. No backend endpoint, server-issued permission or shared WebSocket connection invented.

### SH07 shared locale assembly evidence (input 4166190)

Extended Rule 18 / Gate 8 namespace merge and Gate 3 no explicit any: source repaired in src/i18n/messages.ts, src/i18n/merge_locale_sources.ts and scripts/check_locale_merge.mjs. Original feature dictionaries retained; no mutation/aliasing of imported dictionaries intended. Regression tests authored, full registry typecheck/build and actual collision count pending. Existing collisions not waived; no gate row marked fully passed. Active Hindi and namespace ownership remain open.

### SH02 / SH08 destination policy and behavioral fixture evidence (input ed1494f)

Gate 1 transport/security: source repair in src/lib/api_endpoint_policy.ts and src/lib/api.ts rejects unknown destinations before forwarding request headers, with allowlist derived from current proxy and configured backend. Gate 5 security remains partial: actual backend/CSRF/tenant contracts, raw transport and deployment integration unverified. Gate 8: policy and transport regression cases authored; owning Manager members/POS test fixtures repaired; previous CI evidence recorded in tracker. No whole-row PASS, no release waiver.

### SH06 security dependency candidate

Gate 3 dependency allowlist/lock integrity and Gate 8 security audit: actual committed dependency graph remains vulnerable per run 49100465489. Read-only resolver candidate job added; it emits a reviewable lock diff and post-resolution audit evidence without modifying the branch. No dependency audit PASS claimed. Isolated API destination checks at b65d63a: 13/13 executed; integrated Vitest and all gate-wide evidence pending.

### SH05/SH06/SH08 focused evidence (input d56a84e)

- G7.035: observed real axe violations at 4166190 (aria-allowed-role, aria-required-children, heading-order). Source-repaired four explicitly authorized Manager Dashboard markup files; retained real axe and added structural assertions; actual post-repair axe/browser verification pending. No global WCAG PASS.
- G8 regression / Architecture Rule 75D: attendance fixture status aligns with actual Zod enum, lateMinutes retained; all records schema test authored. Payroll modal test selects owner handlers on shared URL. No assertions skipped; latest completed full suite 4675/4683, 8 failures.
- G8.024: three shared lint warnings source-repaired; global 519 errors/854 warnings at previous completed run; rerun required.
- Dependency security: d56a84e lock-only audit verified via CI artifact 16671264923 (zero-length candidate diff and 0 total vulnerabilities); locked install and repository tsc/shared regression PASS. Full build/test and committed-lock main audit pending. No release-wide check marked complete.
- G8.003/G8.004/G8.026 remain open: 41 prior conflicting locale leaves, no silent suppression, active Hindi unverified.

### B01 consolidated shared development-envelope and runner repair

G1/Rule 14 & 31: shared dev-only mock response builders now produce typed canonical pagination metadata and UUID request IDs; actual live API untouched. G3: CI-evidenced prefer-const repairs and ten any-typed helper/return declarations removed. G8: node:test suite assigned to correct runner while remaining mandatory under npm test and i18n:merge; no skipped test. New regression cases not yet executed. Global lint, locale namespace ownership, live auth/tenant contract and browser gates remain open.

### B01 locale formatting evidence (input c9b86ff)

Extended Rule 18 / ARCH-L4458 / UX-L1307 / G8.003–004 and G8.026: 27 prior registry-order conflict events source-repaired through exact formatting-equivalent dictionary edits, evidence in MASTER_BATCH_TRACKER.md. 12 historical semantic events require owner-specific consumer migration; unique namespace, Hindi parity and actual full-registry verification remain NOT_VERIFIED. No whole-rule pass.

### B01 consolidated locale ownership evidence (input 0147a5f)

Two final historical registry-order conflict events addressed by preserving invoice-specific financial privacy guidance under each billing owner's namespace in EN/HI (no actual TS consumers found in default-branch indexed search; direct invoice/table read confirms those specific views no longer reference it; exact branch guard checks stale literal references). Payment methods and plans retain their more specific privacy-safe mutation failure notices under unique owner keys; all four existing onError call sites per owner updated; invoice/overview generic message retained. No sensitive backend errors exposed. Added mandatory check_locale_owner_migrations.mjs to validate eight Admin owners' exact migrated EN/HI leaves and reject stale literal references before the full registry audit. Combined source repairs address all 39 historical collision events (27 formatting, 2 report, 8 navigation/exercise, 2 billing); full 142-source CI still required to establish actual zero. Unique root isolation across all features, active Hindi assembly, full semantic rule compliance remain NOT_VERIFIED. Architecture Extended Rule 18, UX §32/localization naming, G8.003/004/026 remain open pending evidence. No B02 execution.

### B01 executed consolidated evidence (input 15f93c1)

CI run 49105299676: fast-static-evidence job 151052429268 locked install PASS, full repository TypeScript PASS (relative host import resolved previous typecheck failure), committed-lock npm audit PASS / zero vulnerabilities. Node locale regression tests PASS, eight scoped owners EN/HI migration guard PASS with zero violations. Actual 142-source audit found two newly exposed formatting collisions in communications_history after 39 previous events were source-repaired; no gate waived. Focused-regression-evidence job 151052429100 PASS 59/59 tests across 10 files, including all six prior behavioral failures and new helper/locale tests. Fixed both history duplicate values to literal quotation punctuation after checking exact corresponding strings across all four communications dictionaries. Latest full locale audit must confirm zero; latest full regression, ESLint/build, real authorization/tenant/socket/CSRF and browser gates remain open. G8.003 root uniqueness and active Hindi NOT_VERIFIED even if leaf audit passes. B01 IN_PROGRESS; no B02.

### SH02 / G1 and G5 raw transport evidence

SOURCE_REPAIRED: raw server adapter destination allowlist derived from exact existing source-declared Auth callers, preserves raw status/redirect/no-store contract. Six cases authored; current CI pending. Live backend and effective authorization/tenant scope still NOT_VERIFIED. No parent gate marked complete.

### SH01/SH02/SH08 verified evidence and dev auth boundary

- G8.004/G8.026 registered EN leaf audit: verified PASS at 6616c19, 142 sources/0 collision events; EN/HI migrated-owner guard 0 violations. G8.003 full unique namespace and active Hindi still NOT_VERIFIED.
- Dependency audit and repository TypeScript: executed PASS at 6616c19, zero vulnerabilities. Focused shared/behavior tests 65/65 PASS at b1c9fd5 (raw origin tests included); full suite and build latest commit pending.
- G1/G5: removed legacy browser auth session minting from shared dev dispatcher, retain real server route and reject unknown fixture false success. New mounted-server and bypass regressions authored; latest actual results pending. Effective permissions/tenant contract remains missing; no authorization pass inferred.

### B01 — completed run 49105804307 and shared dropdown repair (input 319114d)

Actual GitHub Actions run https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49105804307, verification job 151054020904, completed FAIL solely at repository ESLint step: 478 errors / 851 warnings. Locked install, installed Next docs existence, TypeScript, 47/47 shared tests (5 files), full 4728/4728 Vitest tests (1802 files), EN registry check, production build and npm audit (0 vulnerabilities) passed. Focused job 151054021214: 80/80 tests (13 files). Resolver candidate job 151054021200: resolver exit 0 and candidate audit exit 0; no additional lock change applied. All results refer to input 319114d only; they do not certify subsequent edits. Lint diagnostic breakdown: 173 explicit-any, 145 synchronous state-in-effect, 95 ref-during-render, 31 display-name, 9 memoization, 6 render external mutation, 5 prefer-const, 4 unescaped entities, 3 empty object type, 3 rules-of-hooks, 2 optional-chain non-null assertions, 2 impure render. Repository gate remains mandatory. Later business leaf-owned repairs remain assigned to owning scope; no Batch 02 or other later batch started.

Shared source commit 62b957e: src/components/ui/SearchableDropdown.tsx removes synchronous reset in effect, clears search on actual close paths, adds Escape dismissal/trigger focus restoration, native focusable option buttons and disabled state, visible focus token, 44px minimum height and removes fixed minimum-width overflow pressure. Existing selected value and option callbacks retained. New SearchableDropdown.b01.test.tsx tests reset/focus/disabled/selection behavior; auth offline regression const corrected without removing any assertion. New verification is pending; no actual WCAG or viewport pass claimed. G7.027/029/031/036/039 and G8.008/023/024 partial only. The shared component still requires full listbox keyboard semantics and localization review. No unrelated business module changes.

Hindi: src/i18n/request.ts and src/providers/IntlProvider.tsx still fix en; root html lang=en. Existing merge only registers EN. Add separate strict diagnostic for exact registered Hindi companion presence, leaf-key parity and cross-source collisions. This does not activate Hindi or establish a language preference contract. Add public login viewport smoke against real production build without mock or credentials; unauthenticated only; authenticated/live backend, authorization, tenant, session/CSRF/socket and role E2E gates remain open. B01 IN_PROGRESS; B02–B37 unchanged.

### B01 — actual CI 49111434872 / 89d02c0 and consolidated Hindi/runtime repair

Actual run https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49111434872: focused job 151071885092 PASS 82/82 (14 files), including both shared dropdown regressions; fast-static job 151071885216 PASS repository TypeScript, locked install, EN 142 sources/0 collisions, 8 EN/HI scoped owner guards/0 migration violations and npm audit/0 vulnerabilities. Public responsive job 151071885161 PASS production build, real Chromium unauthenticated login, document viewport/content widths exactly 320/320, 768/768, 1280/1280; submit target >=44x44 and inside viewport per executed script. Scope only public login in EN; not authenticated, WCAG, zoom or all-route pass. Hindi diagnostic job 151071885431 FAIL: 142/142 companion files present; 20 key-parity defects (17 missing keys, 3 translated identifiers), 66 collision events (56 store, 8 workout, 2 shell). Main job 151071884911 ESLint step failed; full job not yet complete at retrieval. Historical full 4728/4728 and build pass at 319114d remain historical.

Source commits 2b3169b, 94ec4ce, b62433b: direct shared locale dependency repairs only, preserving English registry, all existing feature behavior and owner files. Restored exact ICU {count} keys and churn recovery copy, notification action, three incorrectly translated maintenance identifiers, missing POS description including thermal receipt behavior. Reconciled 56 store duplicate labels using verified same-meaning English keys and existing complete Hindi translations from order-management owner; reconciled 8 workout duplicate punctuation/copy events and 2 shared shell navigation labels. Expected repair of all observed parity/collision events; fresh strict Hindi audit required. No override of differing English meanings; full namespace isolation and translation quality still open. No B02 execution; shell files changed only shared locale leaves required for global host registry, no shell implementation work.

Source b40a865: removed 24 explicit any annotations in shared development fixture handlers using existing inferred types and guarded sort lookup, typed generic/registry lookup; remaining legacy fixture mutation shapes and repository leaf lint unresolved. No lint rule suppression or production permission changes. Fresh tsc/behavior/lint required. Source b8a2d7f: generated exact 142 Hindi imports in audited English registry order, translated inline host session labels, validated en/hi deployment locale selection, consistent root HTML lang, server request and client provider selected messages, no English fallback for Hindi, no route relocation or cacheComponents relaxation. New deployment setting NEXT_PUBLIC_APP_LOCALE=hi (default en; invalid values rejected); build-time selection, NOT per-user language switching or verified backend preference. Separate EN/HI production Chromium matrix verifies exact login submit translation, html lang, and 320/768/1280 responsive checks; unit selection tests mandatory in focused CI; actual Hindi registry order guarded. New runtime integration is SOURCE_REPAIRED, not VERIFIED until CI. Per-user language switching, complete namespace/ICU/semantic parity, global lint, authenticated/live tenant/auth/CSRF/realtime, complete WCAG and per-clause evidence remain open. G3.016, G7.027/029/031/036/039, G8.003/004/008/022/023/024/026/027/029 scoped evidence only. No gate waived, no formal closure. B01 IN_PROGRESS; B02–B37 unchanged.

### B01 — user-directed static-only execution (input 3c0dff4)

Actual CI run 49111930890: fast-static job 151073468105 EN 142 registered dictionaries/0 collisions, eight scoped EN/HI owner migration guards/0 violations, installed-lock security audit PASS/0 vulnerabilities. Hindi job 151073468367 PASS 142/142 companions, missing 0, key parity defects 0, collisions 0, runtime registry order guard passed; all 86 previously reported dictionary defects resolved at input. Static tsc FAIL: 14 parser diagnostics in manager/superadmin/trainer fixture handlers caused by previous malformed callback replacements. Source 6244c6c corrects all 14 callback parentheses, guards trainer generic sort lookup with existing keys, replaces two Admin fixture argument any casts with exact fixture parameter types. Further type checking/lint must confirm; no claim of zero errors. Prior ESLint step FAIL; full log not retrieved while running.

User explicitly directs static fixes only; do not execute browser/runtime or full behavioral verification for ongoing static work. Existing workflow verification, focused tests and EN/HI browser jobs retained, available on manual workflow_dispatch for later explicit release verification; normal pushes run repository tsc, full ESLint, EN/HI static dictionary diagnostics and dependency audit/resolver only. No lint rule disabled, no test deleted, no gate marked PASS by skipping. Runtime-dependent rules are DEFERRED_TO_HOST_RUNTIME per user direction, not certified. Existing runtime results remain historical. G8.003/004/026 dictionary presence/parity/collision evidence at 3c0dff4, namespace isolation and semantic translation quality remain partial; G8.022 FAIL at input/source correction pending CI; G8.023/024 FAIL at input; G8.029 PASS at input. B01 static scope IN_PROGRESS until static findings reconciled; production/release closure remains unverified; B02–B37 not started. No broad scope expansion.

### B01 — consolidated static-only repair / input f9e3333

Actual completed run https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49113290261: fast-static 151077769795 EN 142 sources/zero collisions, 8 owner migration guards/zero violations, locked npm ci PASS, committed npm audit PASS/0 vulnerabilities; tsc FAIL with ONE TS2322 (superadmin shared jobs retry-all used unsupported PENDING status); ESLint FAIL 450 errors/851 warnings repository-wide (previous 478 errors). Hindi 151077769786 PASS; dependency-remediation-candidate 151077769595 PASS; runtime verification 151077770673, focused regression 151077770708, browser 151077771197 SKIPPED as explicitly directed. No runtime was executed. Historical tests unchanged; no new runtime evidence claimed.

Source c8f55a4: repair sole retrieved tsc defect via existing canonical jobs status DELAYED (queued retry; existing schema has ACTIVE/COMPLETED/FAILED/CANCELLED/DELAYED only), both retry paths use canonical constants; no schema expansion or backend contract invention. Remove 28 explicit any occurrences from shared development fixtures using known types, typed attendance fixture copy and callback inference, known notification unread contract (fix isRead mismatch), typed Admin partial inputs and settings, manager typed attendance record. Remaining legacy mutation shape and third-party chart declaration typing open; JSON boundary validation incomplete. Source d6f7253: shared dropdown semantics, accessible combobox invalid state, listbox separated from search textbox and empty status, native keyboard option activation, Arrow/Home/End navigation and Escape focus return, focus-out dismissal, 44px minimum targets, accessible theme tokens, z-40 and EN/HI shared zero-business strings. Manager shared wrapper now delegates to generic control preserving public props and trigger ID; regression query updated for intentional semantic role change. Full caller compatibility and WCAG not verified (runtime deferred). G3.016 and G8.022/023/024 source repaired partially, fresh CI required. G7.027/029/031/036/039 and G8.003/004/026 partial source/static evidence, no full gate PASS. Existing governing architecture and UX source excerpts re-opened (enum registry, module fixture ownership, semantic tokens, keyboard, 44px, z-40); not full per-rule review in this execution. B01 static IN_PROGRESS; B02–B37 untouched. Global lint failures in later feature owners do not authorize starting those batches. Production certification deferred, not waived.

### B01 — consolidated static-only input 3050a73

Actual completed CI https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49118003854: job 151092619305 EN registry 142 sources/0 collisions, 8 owner migration guards/0 violations, npm ci PASS, npm audit PASS/0 vulnerabilities; TypeScript FAIL only TS2769 ManagerSearchableDropdown triggerId missing from isolated ambient alias declaration. Prior Superadmin retry-status TS2322 no longer present. ESLint FAIL 422 errors/849 warnings (450/851 prior). Breakdown: 7 Admin shared fixture errors, 12 Superadmin shared fixture errors, 34 Trainer shared fixture errors, 3 chart declaration errors = 56 shared explicit-any errors; 366 other repository errors, not automatically authorized feature work. Manager shared handler no remaining lint errors in input diagnostic. Hindi job 151092619660 PASS; resolver 151092619594 PASS. Runtime/full regression/browser jobs 151092620657/151092620806/151092620925 SKIPPED per user static-only authorization.

8a1185b: removed all 53 identified explicit-any occurrences in three shared fixture handlers, based on real owner types/fixtures/schemas; typed Trainer collections via structuredClone, repaired diet isActive and workout exercises/tags fixture fields, reused canonical trainer progress/session/leave statuses; typed Admin request partials and records; typed Superadmin constructors, restored actual BackupRecord fields (tenantName, timestamp, sizeMB and SUCCESS status, retaining existing compatibility fields), aligned migration duration/status and coupon state. Existing development mock transport guard remains exact NODE_ENV==='development' AND explicit demo flag and excludes auth. Legacy JSON.parse shapes are still not fully validated: annotations do not constitute runtime validation or prove no mock leakage in unrelated leaves. Manager dropdown relative host import intentionally bypasses verified isolated feature host-stubs.d.ts ambient alias collision; same existing pattern used by mock_response.ts. No isolated declarations or feature implementation changed. de98134: eliminated 3 remaining explicit-any occurrences in shared chart declaration using installed ApexCharts domain types, removed unrestricted index signature. Potential new owner chart typing errors must be evaluated against actual compiler; fresh verification required. All 56 input shared explicit-any diagnostics have source repairs, not verified pass. No production backend contract invented. No lint rule suppressed. No runtime/test execution.

Static inspection: role entry still redirects via existing route constant; role 404 uses semantic text/focus/touch classes; root tsconfig strict:true, but noUncheckedIndexedAccess and verbatimModuleSyntax absent (cross-owner migration remains open). Relevant original architecture excerpts (Rule 27 and type strictness, module-owned MSW and API boundaries) re-opened; individual row dispositions updated in enterprise checklist and rule registry without promoting unverified full compliance. Full 507-clause semantic reconciliation remains incomplete, noUncheckedIndexedAccess/verbatimModuleSyntax migration and global lint/fixture owner boundaries remain open. B01 static IN_PROGRESS pending fresh actual tsc/lint and scoped reconciliation. B02–B37 untouched. Production certification deferred.

### B01 — shared static lint verified clean / input 55368e8

Actual CI https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49120459572: fast-static job 151100349682 completed; EN 142 sources/0 collisions and 8 scoped owner migration guards/0 violations, locked install, dependency audit 0 vulnerabilities PASS. Hindi job 151100349233 PASS; resolver 151100349470 PASS. Runtime/behavior/browser jobs skipped per user static-only instruction. Ordinary tsc FAIL one TS2769 at ManagerReportsOverviewAttendanceChart.tsx(47,7), caused by widened responsive legend.position string under stricter shared ApexOptions; previous dropdown TS2769 resolved. Global ESLint 366 errors/848 warnings (input 422/849 previously); full log parsed all 366 diagnostic entries including multiline errors. Shared/root Superadmin role-entry errors ZERO: all 56 prior shared explicit-any errors verified resolved. Feature-level error ownership: Admin 143, Manager 69, Public 3, Superadmin 56, Trainer 95. These are not all B01 defects and must not be repaired by unauthorized expansion into later feature owners. Global gate remains FAIL; no false zero-error claim.

1a6e891 source repairs: contextual ApexOptions type on the sole failing Manager chart call, no change to chart layout/data; direct consequence of approved shared chart typing repair, not activation of Manager business scope. ThemeToggle uses semantic color/focus/hover tokens, 44px minimum targets, 18px icons, reduced-motion transition and EN/HI labels; storage failures retain document theme, unused catch bindings removed. Removed unused Manager attendance fixture variable, unchanged fixture logic. Demo session cryptographic UUID generation no Math.random fallback; production/unrecognized environment denied at direct credential lookup/issuance/refresh/identity methods. 3d73bb3: reject unrecognized demo role rather than substituting Admin; direct mock dispatcher rejects environments other than development/test; source production-isolation regression added (not executed). Existing dev email-only credential lookup retained intentionally; not a real authentication contract, security certification not claimed. Real backend and auth cookie paths unchanged. Logout hard navigation warning intentionally retained pending security-safe navigation design; full reload currently clears role-local state after server-confirmed logout. Existing full lint/typecheck gates unchanged.

Strict compiler migration diagnostic added to fast-static workflow with --noUncheckedIndexedAccess --verbatimModuleSyntax --incremental false, separately from ordinary tsc. Root flags remain absent: enabling across all owners without fixing actual diagnostics would be misleading and exceeds bounded B01 work. No compiler suppression or weakened gate. Original architecture strictness excerpts reopened; complete 507-clause review not achieved. Updated 15 individual enterprise gate rows and 7 canonical registry rows with actual evidence. B01 shared lint repair VERIFIED at input, static closure still IN_PROGRESS because fresh ordinary compiler and strict migration diagnostics pending, shared owner boundaries/legacy input validation and rule reconciliation incomplete. B02–B37 remain PLANNED; no runtime certification or execution.

### B01 — ordinary TypeScript verified; strict migration input 38419ac

Actual completed CI https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49137860782, fast-static job 151155680192: ordinary npm run typecheck PASS (0 errors), previous chart TS2769 resolved; npm ci PASS; 142 EN registered dictionaries zero collisions; 8 EN/HI owner migration guards zero violations; npm audit 0 vulnerabilities. Hindi job 151155680662 PASS; resolver 151155680397 PASS. ESLint FAIL global 366 errors/843 warnings, shared errors ZERO. Runtime/full behavioral/browser jobs 151155681743/151155681835/151155681900 SKIPPED by user direction.

New strict compiler diagnostic (--noUncheckedIndexedAccess --verbatimModuleSyntax --incremental false) FAIL with 281 errors. Actual parsed ownership: 78 shared source errors, 3 public E2E source errors, Admin 61, Auth 3, Manager 13, Public 9, Superadmin feature 51, Trainer 63. No B01 Superadmin root diagnostics. Error codes: TS18048 187, TS2322 27, TS2345 28, TS2532 16, TS2769 14, TS1484 7, TS2538 2. Shared diagnostics: mock dispatcher 21, Trainer fixtures 20, Manager fixtures 19, Superadmin fixtures 11, formatters 3, Admin fixtures 2, EmptyState/MetricCard 2. All 78 shared and 3 Auth diagnostics addressed at source in 3dbe472/f0707f0 (fresh compiler must confirm). Shared guards avoid spreading undefined records, parse query path safely, narrow regex captures, use ISO date slices, validate time components and masked email parts, import icon types only. Selected development fixtures now return a canonical failure rather than unrelated-record success; PT assignment path segment corrected to match existing endpoint pattern, Trainer member/workout/exercise and Manager referral/shift missing targets fail explicitly. These changes are source-only and may alter dev fixture error behavior intentionally; no live endpoint contract changed. Auth login removes Math.random request identity fallback, retains cryptographic generation, narrows own-property error-code mapping. Legacy JSON.parse mutation payload validation remains incomplete; no runtime execution or broad production assurance claimed. Three public E2E diagnostics and 197 remaining feature-owned diagnostics remain assigned to owners, not claimed repaired. Root strict flags not yet enabled because migration remains incomplete. No later batch implementation initiated. Full 507-clause semantic review still incomplete; relevant original architecture rule excerpts re-opened, both full governing documents not reread end-to-end in this turn. Updated 12 enterprise checklist and 7 canonical registry rows. B01 static IN_PROGRESS pending actual fresh CI and remaining bounded reconciliation; ordinary compiler milestone verified; release runtime certification deferred.

### B01 — bounded static disposition, input 59ba371

Actual CI https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49142278783 at retrieval: ordinary tsc PASS, EN gate PASS, locked install PASS, Hindi job 151169742886 PASS, dependency resolver 151169743253 PASS. Fast-static job 151169743299 still running: combined strict compiler step completed FAILURE, ESLint in progress, audit pending. Job log endpoint returned 404 BlobNotFound while job running, so exact residual strict diagnostics and confirmation of all 81 source repairs are NOT_VERIFIED. All three runtime/browser/behavior jobs skipped. Historical evidence at 38419ac remains 281 strict errors, 366 lint errors/843 warnings and 0 shared lint errors; no extrapolated new counts.

b4ec5ec source repairs: apiFetch sets default Accept-Language from active deployment locale without overwriting explicit caller values (architecture section lines 4604–4627); regression authored only. EmptyState default EN/HI copy, text/focus semantic tokens, 44px minimum action target and readable wrapping; MetricCard readable title/value/subtitle, semantic focus ring and removal of nested interactive role when href and callback coexist, preserving click callback on native link. Existing palette/decorative KPI colors retained; full token redesign not claimed. No runtime verification or release certification. Relevant original architecture and design excerpts reopened (Accept-Language, typography, touch targets, content overflow); full 507-clause semantic review not complete.

#### Bounded closure decision / genuine unresolved dependencies

| Area | Evidence | Disposition |
|---|---|---|
| Ordinary compiler | Actual 59ba371 CI PASS | VERIFIED at input |
| Shared lint | Actual 38419ac 0 shared errors | VERIFIED historical; fresh lint pending |
| Strict flags | Root flags absent; strict diagnostic failure at 59ba371, unavailable log | OPEN; cannot verify 81 repairs without actual diagnostics |
| Feature-owner defects | 197 feature-owned plus 3 public E2E strict diagnostics at prior input, 366 global lint errors | BLOCKED_BY_SUPPLIED_SCOPE for B01; assign to actual feature owners, no false global pass |
| Effective permissions | src/lib/usePermissions.ts always denies unverified grants; AuthUser does not supply grants | CONTRACT_MISSING; cannot restore positive authorization without authoritative backend contract |
| Realtime | src/lib/socket.ts production stub unavailable; no verified connection/auth/event schema | CONTRACT_MISSING; cannot fabricate live transport |
| CSRF/tenant/refresh | no verified host issuance, tenant override, refresh contract | NOT_VERIFIED / CONTRACT_MISSING; no invented wire contract |
| Shared legacy fixture input | selected indexed guards and canonical errors; remaining JSON.parse payload shape validation | PARTIAL; owner schema migration still needed |
| Full governing rule reconciliation | 507-row index, scoped evidence recorded, not all clauses reviewed | OPEN |
| Runtime release | user requests static-only, no behavioral or browser execution | DEFERRED_TO_HOST_RUNTIME; not a static closure prerequisite, not a release pass |

B01 remains IN_PROGRESS; B02–B37 PLANNED. A successful ordinary compiler cannot waive strict compiler, lint, authority contract or rule requirements. Do not repeat already verified milestones or start unrelated feature work. Next action is to read completed actual CI diagnostics and repair only residual shared-source issues; contract-dependent gaps require supplied authority, not repeated speculative rewrites.

### B01 — final bounded diagnostic disposition / input e9d45d3

Completed actual CI https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49142278783 at 59ba371: fast-static job 151169743299 ordinary tsc PASS (0), combined required flags diagnostic FAIL 200 (previous 281; precisely all 78 shared + 3 Auth input findings cleared, no residual shared/Auth source errors), full ESLint FAIL 366 errors/843 warnings (zero shared/Auth/role-entry errors), EN 142 registered sources zero collisions, 8 EN/HI owner migration guards zero violations, npm ci PASS, npm audit 0 vulnerabilities. Hindi job 151169742886 and resolver 151169743253 PASS. Runtime jobs skipped. No remaining compiler/lint diagnostics in authorized shared source from this completed run. Do not generate speculative patches or repeat already verified repairs. Exact remaining error ownership recorded below from actual complete log, not estimates. Latest e9d45d3 CI https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49142697179 fast-static job 151171062555 at retrieval: Set up job: success; Run actions/checkout@v4: success; Run actions/setup-node@v4: success; Full locale gate (no dependency install required): success; Locked dependency install: success; Repository TypeScript diagnostic: success; Required strict compiler flags migration diagnostic: in_progress; Repository ESLint diagnostic: pending; Committed-lock dependency security audit: pending; Post Run actions/setup-node@v4: pending; Post Run actions/checkout@v4: pending. Hindi/resolver passed; runtime jobs skipped. Latest source changes therefore not fully reverified unless the actual newer completed job establishes that.

| Owner | Strict TS errors | ESLint errors | Disposition |
|---|---:|---:|---|
| frontend_admin/admin_attendance/attendance_dashboard | 8 | 6 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_attendance/attendance_reports | 0 | 10 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_billing/billing_coupons_management | 0 | 6 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_billing/billing_plans_catalog | 0 | 6 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_billing/billing_subscription_invoices | 1 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_billing/billing_subscription_payment_methods | 2 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_billing/billing_subscription_plans | 3 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_billing/billing_subscriptions_overview | 4 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_billing/billing_usage_analytics | 2 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_communication/communication_notices_and_announcements | 2 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_communication/communication_notifications_center | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_communication/communication_whatsapp_campaigns | 0 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_dashboard/dashboard_overview | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_data_export/data_export_requests | 3 | 0 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_expenses | 8 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_payments | 8 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_payouts_management | 0 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_payroll_management | 3 | 5 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_payroll_report | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_plan_revenue_analytics | 0 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_profit_and_loss_report | 0 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_revenue_report | 0 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_salary_advance_management | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_staff_dues_management | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_staff_ledger_management | 0 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_summary | 8 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_gyms/gyms_branches_directory | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_gyms/gyms_comparison | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_gyms/gyms_health_alerts_monitoring | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_hr/hr_performance_analytics | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_hr/hr_staff_management | 2 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_members/members_blacklist_management | 2 | 6 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_members/members_directory | 0 | 7 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_navigation/components | 0 | 7 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_navigation/hooks | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_profile/profile_overview | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_sales/sales_membership_growth_report | 0 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_sales/sales_membership_report | 0 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_sales/sales_memberships | 1 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_sales/sales_overview | 0 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_sales/sales_pending_payments | 0 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_sales/sales_store_sales | 0 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_security/security_audit_logs_explorer | 0 | 5 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_security/security_permissions_management | 2 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_settings/settings_management | 2 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_attendance/attendance_tracking | 0 | 5 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_communications/communications_automations | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_communications/communications_churn_recovery | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_communications/communications_compose | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_dashboard/business_settings | 0 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_dashboard/profile_and_security | 2 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_finance_expenses/expense_register_and_reporting | 5 | 7 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_finance_expenses/finance_payments_and_summary | 0 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_grievances/grievance_resolution | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_inquiries_crm/inquiries_pipeline | 0 | 6 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_members/members_directory | 0 | 9 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_membership_plans/membership_lifecycle | 0 | 7 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_navigation/components | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_reports_referrals/referrals_rewards | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_schedule_personal_training/trainer_schedule | 4 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_staff_hr/payroll_and_ledger | 1 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_staff_hr/staff_directory | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_workout_diet_library/exercise_library | 1 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_workout_diet_library/library_diet_plans | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_workout_diet_library/workout_plan_management | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_public/public_landing/landing_booking | 3 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_public/public_landing/landing_contact | 3 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_public/public_landing/landing_experience | 3 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_account/account_profile_overview | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_billing/billing_invoices_management | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_billing/billing_plans_management | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns | 0 | 7 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_communication/communication_messaging_center | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_dashboard/dashboard_overview | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_gyms/gyms_directory | 51 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_platform_shell/platform_shell_layout | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_support/support_tickets_management | 0 | 31 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_system_ops/system_ops_backups | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_system_ops/system_ops_cache_management | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_system_ops/system_ops_infrastructure | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_system_ops/system_ops_jobs | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_system_ops/system_ops_migrations | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_team/team_management | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_account/account_notifications | 0 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_account/account_personal_profile | 0 | 5 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_account/account_security | 0 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments | 0 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_coaching/coaching_exercise_management | 0 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_coaching/coaching_individual_progress | 4 | 5 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_coaching/coaching_progress_comparison | 3 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_coaching/coaching_sessions | 13 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_coaching/coaching_workout_plans | 0 | 6 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_dashboard/dashboard_overview | 3 | 9 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_earnings/earnings_overview_and_ledger | 10 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_members/members_directory_and_profile | 6 | 6 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_members/members_trainer_notes | 2 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_navigation/components | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_navigation/hooks | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_operations/operations_leave_requests | 3 | 6 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_operations/operations_member_attendance | 6 | 17 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_operations/operations_trainer_attendance | 10 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_operations/operations_weekly_availability | 3 | 6 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| public E2E source | 3 | 0 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| Total | 200 | 366 | Global gate FAIL |

Status: B01 BLOCKED, not falsely closed. Identified bounded shared diagnostic repairs VERIFIED at 59ba371. No new source edits in this reconciliation because no actual residual shared diagnostics were found. Root strict flags remain absent, mandatory whole-repository gates remain failing. Feature-specific migration is outside approved B01 scope. Missing authoritative effective permissions, socket connection/auth/event and CSRF/tenant/refresh contracts cannot be fabricated. Legacy dev fixture input validation/physical owner boundaries and full 507-rule semantic reconciliation are incomplete; not a certified static pass. The 200 diagnostics include three public E2E SOURCE type errors (no browser execution). Other feature batches are not started. Runtime remains deferred by user direction. Separate a blocked work disposition from formal closure; no gate waiver. Latest source commit e9d45d3 remains under fresh static CI; only documentary evidence updated here. Resume only to reconcile actual new shared diagnostics or supplied contracts/approved cross-owner migration, not speculative source rewrites.

### B02 — platform_shell_layout / first static execution checkpoint

User explicitly authorized starting B02 after B01 was marked BLOCKED. This changes sequencing only, not the mandatory global gates or B01 contract gaps. B03–B37 remain PLANNED. Input 70b67ab; source commits 24c99f1 and 4064445. Actual completed pre-B02 source CI 49142697179 (e9d45d3), job 151171062555: ordinary tsc PASS, additional strict flags FAIL 200 (none in B02 or shared sources), full ESLint FAIL 366 errors/843 warnings (one B02 error in SocketProvider line 32, react-hooks/set-state-in-effect), EN/HI parity/collision and dependency audit PASS, 0 vulnerabilities. No runtime jobs executed. Source inspection used 30 indexed owner paths and fetched relevant source/contracts/test files; this is not a fresh non-truncated physical tree audit or complete 507-rule semantic review. Original architecture Rule 79 and relevant design/architecture excerpts consulted; no full end-to-end reread claimed.

| Finding | Governing rule/gate | Actual source action | Disposition |
|---|---|---|---|
| B02-F01 | G8.024, React lifecycle | Removed synchronous socket state update from effect and unmount | SOURCE_REPAIRED; fresh lint pending |
| B02-F02 | G7.030/031 | Filter disabled, negative-tabindex, hidden/inert/aria-hidden focus candidates | SOURCE_REPAIRED |
| B02-F03 | G7.030 | Focus dialog itself when no tabbable control; trap Tab outside or on dialog | SOURCE_REPAIRED; regression authored |
| B02-F04 | G7.031 | Cancel RAF on cleanup, restore connected trigger, Escape only if dismissible | SOURCE_REPAIRED |
| B02-F05 | Rule 79/G4.030 | Single in-flight anchor confirmation, prevent late or rejected promise navigation | SOURCE_REPAIRED |
| B02-F06 | Rule 79 | Existing popstate forward assumption and arbitrary router.push cannot establish complete data-loss guard | OPEN; no history-stack contract invented |
| B02-F07 | G4 client boundary | Theme useSyncExternalStore with stable server snapshot | SOURCE_REPAIRED |
| B02-F08 | G5.012 | Optional invalid websocket URL no longer crashes provider; scheme and embedded credentials rejected | SOURCE_REPAIRED |
| B02-F09 | Rule 21/G5.028 | Existing Socket.IO listeners registered before connect, connect_error handled and handlers isolated | SOURCE_REPAIRED |
| B02-F10 | Rule 21/G5.027 | Separate preexisting direct role socket versus required centralized adapter; authority/auth/event contract not established | CONTRACT_MISSING; no transport invented |
| B02-F11 | G1.012/014, Rule 31 | Remove loose transport cast and duplicate language handling; match local discriminated response schema to actual host envelope | SOURCE_REPAIRED |
| B02-F12 | Rule 73/G3.018 | Convert role constants import to type-only | SOURCE_REPAIRED |
| B02-F13 | G7.027/029/Rule 64 | 404/error/retry controls use semantic neutral accessible tokens, 44px minimum and wrapping | SOURCE_REPAIRED |
| B02-F14 | Rule 26/G6.031 | Bound skeleton width and mobile padding; preserve busy status | SOURCE_REPAIRED |
| B02-F15 | G7 tokens/responsive | Remove raw border fallback and add dynamic viewport modal max-height fallback | SOURCE_REPAIRED |
| B02-F16 | G8 behavioral evidence | Empty dialog focus and restore test authored; existing tests preserved | DEFERRED_TO_HOST_RUNTIME |

No new route, API endpoint, business record, permission or event contract invented. Existing route constants and visible controls retained. Scope exclusively B02 source and tracking documents, no B03 source changes. Neutral recovery button styling intentionally replaces low-contrast primary fill while retaining electric-orange palette elsewhere; not a global rebrand. Actual source repairs not yet verified by new CI. Existing local theme/CSS, top-loader mount, route alias, standalone harness, nested dialog behavior, history direction, host-stub synchronization and full owner rules remain open for subsequent bounded verification. B01 blockers preserved; no release or formal closure claimed.

### B02 — consolidated static repair checkpoint / input 1ea7e99

Actual CI https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49145075386 completed. Fast-static job 151178737538: ordinary TypeScript PASS, required additional flags FAIL 200 global diagnostics (zero in layout owner), ESLint FAIL 365 errors/843 warnings (zero errors AND warnings in layout owner, prior SocketProvider error resolved), EN 142 registered sources zero collision events, 8 locale owner migration guards zero, locked install and npm audit PASS 0 vulnerabilities. Hindi 151178737154 and resolver 151178737453 PASS. Browser/runtime/behavior jobs skipped. Global gates retained; B01 BLOCKED unchanged. No B03 implementation.

New source commit d99057f: topmost dialog stack controls key/focus events and body scroll lock until last owner closes; hidden/disabled focus filtering retained, out-of-order cleanup does not unlock remaining dialog, connected previous trigger restored only when appropriate. Existing role websocket connection now disconnects on the actual verified host subscribeSessionInvalidated event, rejects subsequent event dispatch, and avoids stale connected state; a fresh authenticated shell mount is required for reconnection. No backend connection/auth/event contract invented. Subscriber stale cleanup guarded. Host root/ThemeToggle use dark class, so provider now observes that single authority rather than stale data-theme. Duplicate ambient API declaration removed within leaf; actual session-event signature added; standalone test harness mounts the real ConfirmProvider. Commit 321ff94: nested-dialog and canonical-response regression source authored, not executed.

| Finding | Rule/gate | Disposition |
|---|---|---|
| B02-F01 | G8.024 | VERIFIED_REPAIRED at 1ea7e99, zero owner lint diagnostics |
| B02-F17 | G7.030/031 | Nested dialog ownership and scroll-lock cleanup SOURCE_REPAIRED |
| B02-F18 | G5 session/Rule 21 | Existing socket disconnects on host invalidation SOURCE_REPAIRED |
| B02-F19 | G7 theme | Single host dark-class authority SOURCE_REPAIRED |
| B02-F20 | G2 portability | Duplicate owner ambient declaration removed, session contract and test harness updated SOURCE_REPAIRED |
| B02-F21 | G8 behavior | Nested dialog and envelope regressions AUTHORED_NOT_RUN |
| B02-F22 | Rule 79/G4.030 | Actual host ConfirmProvider useConfirm returns true if no provider. Current role layout mounts it, but standalone/other callers require separately authorized shared fail-closed repair. BLOCKED_BY_SUPPLIED_SCOPE |

Genuine remaining B02 issues: existing history.forward assumes a Back traversal, cannot establish complete safe Back/Forward or arbitrary programmatic navigation coverage without a verified navigation integration contract and caller migration; no speculative history patch. Existing direct socket vs mandatory centralized adapter remains CONTRACT_MISSING. Current topmost stack only covers this hook's own dialogs, not every shared host overlay. New source static CI pending. Complete 507-clause semantic reconciliation and physical non-truncated tree review not claimed; relevant exact architecture excerpts re-opened, previous design excerpts applied. Legacy docs and existing host stub compatibility across other owners remain incomplete. Static-only runtime evidence deferred by user direction; no runtime pass or formal closure claimed.

### B02 — final bounded static disposition / input 4ff12ef

Actual completed CI https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49145901765, fast-static job 151181368408: ordinary tsc FAIL 3 TS2305 (src/lib/api.ts missing notifySessionInvalidated and notifyLogoutFailed; src/providers/QueryProvider.tsx missing subscribeLogoutFailed), required additional flags FAIL 203 (200 previous feature/E2E diagnostics + same 3 regression errors), full ESLint FAIL 365 errors/843 warnings, ZERO owner errors/warnings. EN 142 sources zero collisions, 8 migration guards zero violations, locked install and npm audit PASS 0 vulnerabilities; Hindi 151181368556 and resolver 151181368246 PASS. Runtime/browser/behavior jobs skipped. This is a real B02-introduced integration regression from the incomplete ambient module declaration in d99057f, not a new backend defect. No compiler suppression or weakened gate.

| Finding | Rule/gate | Disposition |
|---|---|---|
| B02-F23 | G2.031/G8.022 | Restored all four actual src/lib/session_events.ts exports in owner ambient contract, preserving host code. SOURCE_REPAIRED abccbbf; fresh CI pending |
| B02-F22 | Rule 79/G4.030 | Guard directly reads existing ConfirmContext and denies missing provider instead of using fail-open useConfirm fallback. ConfirmContext ambient signature derived from actual provider. Other host consumers unchanged. SOURCE_REPAIRED locally |
| B02-F24 | Rule 79/G4.030 | Same-document fragment-only navigation no longer unnecessarily prompts or compensates; existing best-effort history handling explicitly documented. SOURCE_REPAIRED; full traversal/programmatic integration not established |
| B02-F25 | G8 behavior | Regression test source for missing confirmation provider and explicit approval added in 6837a03. AUTHORED_NOT_RUN |

Final bounded disposition: B02 BLOCKED, not closed as compliant. Owner ESLint clean at input; ordinary typecheck regression repaired at source but not yet reverified. Legacy history.forward compensation cannot guarantee Back/Forward direction or arbitrary router.push interception; requires verified host navigation integration and actual caller migration. Central WebSocket authority/event contract missing. Shared host confirmation UI accessibility/other caller fail-open behavior remains outside B02; local guard is now fail-closed. Global strict/lint gates remain failing and full 507-clause semantic reconciliation incomplete. Rule 79 original excerpt re-opened; full originals not reread end-to-end. No runtime execution, no invented contracts, no B03 implementation. Source edits limited to actual in-scope defects; do not repeat speculative rewrites. New CI must verify regression fix before ordinary compiler milestone can be restored. B01 BLOCKED unchanged, B03–37 PLANNED.

### B02 — verified ordinary compiler regression resolution / input 2e69e89

Actual CI https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49228281321 at retrieval: fast-static job 151445828040 ordinary TypeScript PASS, proving all three previous TS2305 regression diagnostics are cleared (B02-F23 VERIFIED_REPAIRED). Full locale gate and locked install PASS; Hindi job 151445827628 and dependency resolver 151445827971 PASS. Additional strict compiler flags step completed FAILURE; repository ESLint still in progress, committed-lock audit pending. Job log endpoint returned 404 BlobNotFound while running; precise residual strict/lint findings at this commit NOT_VERIFIED. Previous completed 4ff12ef run had zero B02 lint errors/warnings and 203 strict diagnostics (200 preexisting owner/E2E plus 3 regression diagnostics). Do not extrapolate exact new counts. All three runtime/browser/behavior jobs skipped. No new source edit justified by available evidence. Final bounded disposition remains BLOCKED rather than falsely compliant: full navigation traversal/programmatic caller integration, centralized realtime contracts, mandatory global tooling gates and full semantic rule reconciliation remain unresolved. B01 BLOCKED, B03–37 PLANNED. This is evidence-only reconciliation, not a new source change; no additional speculative repair cycle or runtime execution.
