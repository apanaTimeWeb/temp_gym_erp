# Smart Gym 360 — Workspace Root Rules (`AGENTS.md`)

> **Full canonical rule documents** (always read targeted sections for exact templates/checklists):
> - Web Frontend Architecture: `Ai_Web_Mobile_project_development_instruction_documentation/WEB_FRONTEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md`
> - Web UI/UX Design System: `Ai_Web_Mobile_project_development_instruction_documentation/WEB_FRONTEND_UI_UX_DESIGN.md`
> - Backend Architecture: `Ai_Web_Mobile_project_development_instruction_documentation/BACKEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md`
>
> **Tier-specific long-term rules** (auto-load when working inside those directories; **read them explicitly when editing from the repo root**):
> - `frontend/AGENTS.md` — Web frontend rules + `frontend/package.json` baseline
> - `backend/AGENTS.md` — NestJS backend rules + `backend/package.json` baseline

## 1. Cross-Layer Precedence & Core Integrity
1. Security, privacy, legal, auth, tenant isolation, and data integrity
2. Platform safety, DB constraints/migrations, transactional integrity (backend) & WCAG 2.2 AA (web)
3. Explicit user-approved scope and verified API/domain contracts
4. Normative architecture docs (`BACKEND_*_V1.md` / `WEB_FRONTEND_*_V1.md`)
5. Design system (`WEB_FRONTEND_UI_UX_DESIGN.md`) / workflow docs (`V2_11` / `V6_4`)
6. Sub-module doc trios & existing repository conventions

- **Evidence Taxonomy:** `VERIFIED` (source path:line / contract / rule), `DERIVED` (deterministic from types/rules), `CONTRACT_MISSING` (strictly unknown external spec — never an excuse to omit code, validation, dialogs, or tests), `ASSUMED` (**FORBIDDEN**).
- **Conflict Codes:** `SOURCE_CONFLICT`, `CONTRACT_CONFLICT`, `BLOCKED_BY_SUPPLIED_SCOPE`, `NOT_VERIFIED`, `BLOCKED_BY_SUPPLIED_CONTRACT`, `STACK_CONFLICT`, `CONFIG_DRIFT`. Never invent resolutions.
- **Anti-Destruction (Zero Feature Eviction):** NEVER delete, strip, or comment out half-built features, routes, endpoints, buttons, or fields to pass audits — add & complete the missing parts.
- **No-Pause / Capability-Truth:** Missing dev server, live DB, Redis, browser, or test runner = `DEFERRED_TO_HOST_RUNTIME` (never fabricate test passes; rate static code separately). Never claim a ZIP exists unless verified on disk.
- **Executive Diamond Protocols:** (1) ZIP labels: `*-PARTIAL-rbg{X}.zip` vs `*-ALL-RBGS-COMPLETE.zip` only at 100%; (2) 3-Table Pre-Delivery Cross-Check Gate before packaging; (3) 1-Click actionable artifacts/modals with Option 1 `(Recommended)`; (4) Concise progress telemetry (English for statuses/evidence/code/paths; Roman Hinglish ok conversationally, NO Devanagari); (5) Balanced RBG density (8–25 findings / 4–18 files).

## 2. Frontend ↔ Backend Parity Laws (Both Layers Must Match 1:1)
- **4-Tier Hierarchy & 1:1 Isomorphism:** Web `src/app/frontend_{role}/{role}_{domain}/{domain}_{capability}/` (`snake_case`) ↔ Backend `src/backend-{role}/{role}-modules/{role}-{domain}/{submodule}/` (`kebab-case`) ↔ API `/api/v1/{role}/{domain}/{capability}/...` ↔ Tests (`playwright_E2E/`, `backend-e2e/`, `backend-selenium/`). Depth = 1, zero sub-submodules, zero action nano-modules, zero conjoined-twin domain mergers, zero barrel files, strict WET across sibling sub-modules.
- **Role-Plane Purity:** Platform/control-plane (`superadmin` / `MASTER_DB`) stays separate from tenant-operational workflows (`admin`, `manager` / `TENANT_DB`).
- **Canonical `ApiResponse<T>` Envelope:** `ApiSuccess<T>` (`success: true`, `message`, `data`, optional `meta` `PaginationMeta`, `requestId`, optional `statusCode`) | `ApiFailure` (`success: false`, `message`, `data: null`, `error`, `errorCode` `DOMAIN.ENTITY.REASON`, `statusCode`, `requestId`, optional `validationErrors[]`). Frontend MSW mocks must be byte-for-byte symmetric.
- **1:1 HTTP Endpoint Ownership:** Frontend sub-modules never call sibling backend sub-module routes to finish owned composite flows; backend exposes dedicated endpoints on the paired controller.
- **Four-Way Enum Parity:** Live DB enum/`CHECK` ↔ all migrations (initial + drift) ↔ backend constants/entity/DTO ↔ frontend filter `<option value>` & drill-down codes (`SCREAMING_SNAKE_CASE`, never translated UI strings).
- **Minor-Unit Money & Single-Conversion Boundary:** Store & transmit integers with explicit `_minor` / `Minor` suffix + ISO-4217 `currency`. Convert **exactly once** (no mixed minor/major math, no `₹`/`$`/`.toFixed()` in JSX, no hardcoded price fallbacks, anti-100× tests like `300000 → 3000`, human CSV exports show `Amount (INR)` major decimals).
- **Multi-Tenancy & Idempotency:** JWT is the sole source of `gymId`/`branchId` (`x-tenant-id` header is context propagation only, never auth). Mutating calls send `Idempotency-Key: UUIDv4` (generated once per intent, reused on retries; backend stores durably in PG). WebSocket uses `socket.io-client` + Redis adapter + save-first DB recovery.
- **Active i18n Languages:** `en`, `hi` (co-located per sub-module; `next-intl` / `nestjs-i18n`). **Encoding:** UTF-8 without BOM, zero mojibake.
- **Active Rule Lookup:** When executing any task in `frontend/**` or `backend/**`, load the corresponding directory `AGENTS.md` first before editing code.

## 3. MANDATORY Submodule Audit, Fix & Re-Check Protocol [P0 — ALWAYS ON]
Whenever auditing, fixing, verifying, or reviewing **ANY** frontend or backend submodule, you **MUST** read the full verbatim workflow skill FIRST and obey it at any cost:
- **Frontend (`01–34`, Gates 1–10):** `.agents/skills/frontend-submodule-audit/SKILL.md`
- **Backend (P0 1:1 Ownership, `01–34`, Gates 1–8):** `.agents/skills/backend-submodule-audit/SKILL.md`

### Non-Negotiable Core Laws (Both Frontend & Backend)
1. **EK BAAR MEIN SIRF EK SUBMODULE [P0]:** Take explicit scope (never guess from last modified folder). One approval = one submodule. Never audit, plan, fix, or test any other unit in the background. Resume unfinished current unit first; never auto-start the next unit from old approval.
2. **Fix Everything Safe Now:** Order: structure & P0 → P1 → P2. Check every missing/partial/`❌`/`⚠️` checkpoint yourself. Fix every safe in-scope bug (small or old) without asking again → rerun failed & regression checks → update tracker. Repeat until done. Never ask `"Baaki fix karun?"`. Re-read original governing docs at every gate.
3. **Layer Write Lock:**
   - **Frontend task:** Only authorized frontend files; **backend is read-only**. Run FE on real test backend (no prod writes/real payments/comms). Preserve every feature/control (`01–04`); live `apiFetch<T>` (`05–09`, `libraries_overview` ≠ `users/directory`); 4-tier tree + 5 gates (`5–20` exec files, `>25` + `3+` distinct workflows = split, Domain Promotion Law) + doc trio/stubs (`10–14`); naming/ceilings/TS/Main (`15–17`); TQ v5/`QueryTenantScope`/RSC/boundaries/RHF+Zod/`useUnsavedChangesGuard`/`useConfirm()` (`18–21`); RBAC/cookies/CSRF/`queryClient.clear()`/env/PII/socket/flags/export (`22–25`); async states/`displayValue()`/safe errors/tables/combobox/UTC/minor-unit/debounce/virtualization/budgets (`26–28`); theme tokens/`z-10..50`/7 viewports+200%+2×/WCAG 2.2 AA (`29–31`); rendered `en`↔`hi` across ALL nested views + disposable standalone `tsc`/MSW + deletion-safety test + fresh diff + 14 Freeze Gates & DoD (`32–34`).
   - **Backend task:** Only authorized backend source, migrations, tests, docs & wiring; **frontend is read-only**. No FE changes/tests, RBG planning, external Python API E2E, Selenium, or prod DB ops during unit task. Strict 1:1 ownership (trace exact method+path→controller→guards→DTO→service→repo→scoped PG→mapper, `libraries_overview` ≠ `users/directory`); preserve features/no fake/DB failure ≠ `0`/edge values (`01–04`); 4-tier `kebab-case`, 5 gates (`5–20` TS/Py files, `>25` + `3+` lifecycles = split), `forFeature()` only, stubs/manifest ≤7/22-§ docs (`05–08`); 82A/DTO/ValidationPipe/`ApiResponse<T>`/pagination/`?format=rag` (`09–12`); JWT/RBAC/actual tenant key (`libraryId` vs `gymId` never guessed!)/`MASTER_DB` vs `TENANT_DB`/security (`13–17`); 39A–B/disposable local `MASTER_DB`+`TENANT_DB` full migration chain (`synchronize: false`, no user DB reset)/0-row `404` vs `409`/live `information_schema` & `pg_catalog` vs raw SQL (`18–21`); Orchestrator+Outbox/Rule 103 durable PG `idempotency_keys` (`409` mismatch)/domain invariants/minor-unit double-entry ledger/UTC+tenant TZ (`22–26`); Redis roles/`afterCommit`/breakers/timeouts/uploads/exports/EN-HI (`27–30`); TS/ceilings/8-state harness/repo checks+Rule 90+14 gates+Rule 113/fresh diff + `BACKEND_RULE_CHECKLIST.md` (`31–34`).
4. **Fresh Jaanch [P0] Before Finishing:** Rebuild inventory from current source (unchanged files, nested flows, alternate branches too — never trust old ticks). Inspect every scan hit; sweep the whole current unit for every confirmed bug pattern; rerun fresh check after the last fix.
5. **Simple Roman Hinglish Chat Format [P0]:** Real paths, commands, and IDs kept exact (NO Devanagari). Initialize `01–34` (+ P0 / 1:1 / applicable original rules, sub-IDs `01a`/`01b` as needed). Show `Pehle` and `Ab` separately (`✅` verified, `❌` bug open, `⚠️` check incomplete, `—` N/A w/ reason; preserve old `❌` after fix, mark `Ab` `✅` only after recheck). Direct Markdown table ONLY (no code block, file link, or "baaki sab sahi"):
   - Header: `**X/Y submodules finished.**` + `**Unit N (\`asli/path\`) — Kaam poora hua / Kaam abhi adhoora hai**`
   - Columns: `| ID / original rule | Checkpoint | Jaancha? | Pehle | Kya fix kiya | Saboot (file:line ya test ka nateeja) | Ab |`
   - Totals math: `Kul rows = ✅ + ❌ + ⚠️ + —`; report missing rows, unique bugs, fixes, changed files, feature match, checks, remaining risks. Never claim `100%` or `production-ready` without proof.
6. **STOP Before Next Submodule [P0]:**
   - If any required fix/check/row remains open → `Kaam abhi adhoora hai`, do NOT increment `X`, do NOT ask for next unit.
   - If `X = Y` → show final table + `X/Y`, finish with NO next question.
   - If current is complete & next is pending → save next unit's exact ID/path + `"haan ka intezaar"` in tracker (never assume ID = `X+1`). Repeat `**X/Y submodules finished.**` after the full table, end with ONLY this line and **STOP immediately**:
     `Kya main **Unit <agla ID> (\`<agla exact path>\`)** ke ye fixes lagakar verify karun?`
   - Only explicit `"haan"`, `"NEXT"`, or a new instruction starting that unit authorizes it (status, silence, or repeating broad scope is NOT approval).
