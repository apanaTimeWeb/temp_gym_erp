# SELENIUM — EK SUBMODULE KA REAL UI E2E TEST

Scope = [role / domain / frontend submodule / exact path]
Instruction = [start / continue / next / status]
Environment = [verified isolated test environment / identify from project evidence]

Governing document = `BACKEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md`

Is short repeat prompt ko backend architecture document ke saath use karo. Rules 27, 43, 101, 112, 112A–112D, 113 aur Gate 14 ki current wording har unit ke liye check karo. Frontend architecture/design documents available hon toh unki applicable requirements bhi follow karo. Backend document ya source absent ho toh affected cases `NOT_VERIFIED` / `BLOCKED_BY_SUPPLIED_SCOPE` rakho aur available independent work continue karo, missing rules ka pass claim mat karo. Evidence ke bina route, backend owner, permission, test ID, result ya contract invent mat karo. Roman Hinglish mein updates do. Paths, commands, IDs aur evidence English mein rakho.

## 1. Ek unit ka sequence [P0]

1. User-selected frontend submodule ka actual path, route, screens aur controls source se verify karo.
2. Uska 1:1 backend submodule, controller, endpoint, permission, database scope aur verified contract map karo. Prefix match ko proof mat mano. Frontend-only control ke liye backend dependency `none` record karo. Shared UI ka test owner Rule 112A se identify karo. Missing owner/source ko `NOT_VERIFIED` rakho, backend module invent mat karo.
3. Sirf isi owning unit ki Python Selenium + pytest suite, local fixtures, inventory aur ledger banao, run karo aur evidence reconcile karo. Test-source aur current unit ke explicitly authorized frontend/backend files mein demonstrated defect fix karke wahi case aur affected regressions rerun karo. Scope unclear ya affected file out-of-scope ho toh evidence, owner aur required change record karo. Missing valid production contract ko guess karke bypass mat karo. Sibling unit, unrelated source ya shared infrastructure silently change mat karo.
4. Current unit ke saare required applicable cases verify hone ke baad hi use complete gino. Agla unit shuru karne se pehle uske exact ID/path par separate approval lo. Current unit incomplete hai toh `NEXT` se use skip mat karo. `status` ya purani broad approval next unit ki approval nahi hai.

Role/domain scope ka roster verified tree/tracker se nikalo, missing/duplicate pairs record karo. Current unit ke scope mein absent Selenium folder ko bhi inventory mein include karo. Shared UI ko source-backed unique suite owner assign karo. Agar owner nahi milta toh candidate routes, `NOT_VERIFIED` aur required owner decision record karo. `Y` = unique scoped units, `X` = fully verified units, `X + open = Y`. Single unit scope mein `Y=1`. Unknown ID/count `?` with reason. Split/reopen par mapping aur reason ke saath tracker update karo. Roster discovery sibling business audit nahi hai.

## 2. Coverage inventory — tests se pehle [P0]

Source se map karo: application → role → domain → submodule → route/page → section/tab → component → functional control → action → state → business workflow. Route tree, registrations, dynamic segments, links, conditional rendering, roles aur feature flags inspect karo. List/detail/create/edit/history/archive pages and post-interaction nested sections include karo. Static decoration ko separate case sirf jab required state convey kare ya action ho. Har route, nested view, form field, button, menu, table, filter, KPI, modal, upload/export aur permitted action ko unique inventory ID do. Har case mein stable case/inventory ID, source path + symbol, route pattern, locator, user role/tenant/branch, precondition, input, expected **visible outcome**, backend dependency or verified `none`, required mode + reason, browser/viewport aur pytest node ID rakho. Case IDs duplicate/stale na hon aur inventory revision record ho. Dynamic routes par known synthetic record ki identity verify karo.

Applicable cases mein `ACTIVE`, `EMPTY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVER_500`, `TIMEOUT`, loading, success, disabled, duplicate, network failure, retry, session expiry aur permission-masked states cover karo. Har `NOT_APPLICABLE` ka source-backed reason do. Missing source, locator, fixture ya runtime ko N/A mat banao.

Forms mein required/optional fields, formats aur boundary values, inline errors, create/edit, cancel, duplicate, double-submit aur reload ke baad saved state verify karo. Search/filter mein matching aur nonmatching records; sorting/pagination mein order aur no missing/duplicate IDs; export/upload mein actual file format and expected contents. Keyboard, focus, applicable EN/HI aur responsive navigation/dialogs ko source/design ke mutabik test karo.

## 3. Real test modes aur data [P0]

Har case ko **execution se pehle** classify karo.

- `UI_BEHAVIOR` — local modal, spinner ya client validation. Mock response allowed sirf is local UI claim ke liye, and actual use record karo. User ne explicitly real-only kaha ho toh mock use mat karo, unavailable case open rakho.
- `CONTROLLED_FAULT` — intentionally induced timeout/network/server error. Injection point aur observed recovery record karo.
- `REAL_INTEGRATED` — persisted read, create/update/delete, server filtering/validation, duplicate protection, auth, role/tenant/branch denial aur business journeys. Real frontend + real backend + isolated PostgreSQL test tenant/database mandatory. Business request ke liye MSW/mock off hone ka evidence do. Fault/UI-only result ko integrated pass mat bolo.

Test data synthetic ho, lekin `REAL_INTEGRATED` mein actual backend se real isolated test DB mein persisted ho. Role 43 ke mutabik actual test tenant provision karo jahan applicable. Test setup ke seeds prerequisites bana sakte hain, par operation under test real browser/API se hona chahiye. Test login aur JWT/session actual configured authentication se lo, forged tenant header ya bypassed guard se permission pass claim mat karo. Existing dedicated **test environment** use kar sakte ho after verifying actual host, database identity, test tenant, running FE/BE builds aur non-production ownership. DB-per-tenant applicable ho toh test master and tenant DB boundaries preserve karo. Actual host, port, database identity, test tenant registry, frontend/backend config and run-owned target verify karo. `localhost` ya naam mein `test` hona akela proof nahi. Existing provided test DB ko bina explicit authorization drop/reset/truncate mat karo. Cleanup sirf verified run-owned test data ka. Production/shared development DB, real payments aur real customer email/SMS/push mat use karo. External provider sandbox/simulator use ho toh us provider ki verification level explicitly alag report karo.

Real persisted mutation ke liye unique test record create/update karo → correct UI feedback and record values verify karo → reload ya fresh UI read se same record verify karo. Actual network request ka method/path, backend request ID aur authorized fresh read-only DB read se same record ID/tenant aur persisted effect correlate karo. API availability and server/database endpoint config verify karo. Browser MSW/service-worker/mock/proxy interception business operation par off ho. Network request alone ya fake success persistence ka proof nahi. Failed/denied/cancel action par actual data unchanged verify karo. DB credentials/secrets/screenshots mein PII expose mat karo. Session and cleanup run-owned test data tak restricted ho.

## 4. Suite structure aur execution

Owner ka backend structure mirror karo.

`backend-selenium/backend-{role}-selenium/{role}-modules/{role}-{domain}/{submodule}/`

Canonical suite `test-{role}-{submodule}-selenium.py`. Importable owner-local helpers `{role}_{submodule}_{responsibility}.py` snake_case. No sibling test/fixture/helper/page-object imports, including indirect imports. Verified generic runtime infrastructure ke beyond business fixture/helper share mat karo. Existing local helper ka resolved `__file__` current suite ke andar verify karo. Role `_test-forbidden.md` aur selected Selenium `pytest.ini` verify karo. Existing large suite mein canonical file runnable rakho, split case files permissible hon toh each case ki single implementation and explicit node mapping rakho. Required shared config change scope ke bahar ho toh exact blocker report karo.

Python Selenium interactive elements aur target states ke liye **stable, unique `data-testid` only** use kare. Missing/ambiguous ID ko case ledger mein record karo. CSS text/name fallback mat lagao. Frontend source change sirf explicitly authorized scope mein karo.

Har owner ke liye fresh pytest process, selected Selenium config mein `python_files = test-*.py test_*.py` aur `addopts = --import-mode=prepend` verify karo. Sibling suite directories ko `PYTHONPATH`/test-managed `sys.path` mein mat add karo. Config unavailable/out-of-scope ho toh claim mat karo. Pehle `python -m pytest -c <verified-config> --collect-only -q <owner-suite>` run karke expected node IDs se match karo. Phir actual `python -m pytest -c <verified-config> <owner-suite> --junitxml=<run-path>/junit-results.xml` run karo. Actual paths/commands repo se verify karo. Zero collected tests failure hai. Each test fresh browser session and independent deterministic data ke saath run ho. Explicit bounded waits use karo. `time.sleep()` synchronization forbidden. Browser/driver teardown aur sirf run-owned data cleanup failures par bhi karo.

## 5. Evidence, retest aur reporting [P0]

Owner-local `frontend-coverage-inventory.json`, `selenium-coverage-ledger.json` aur `selenium-test-contract.md` rakho. Har case ke liye inventory IDs, precondition, expected/actual result, required/actual mode, pytest node including parameters, build revisions, environment, browser/viewport, assertion, result aur evidence link rakho. Source → case → collected test → assertion → execution reconcile karo.

Run-specific `selenium-test-report/<run-id>/` mein actual `frontend-coverage-inventory.json`, `selenium-coverage-ledger.json`, `execution-summary.json`, `junit-results.xml`, failure screenshots, sanitized browser logs aur `TEST_VERIFICATION_REPORT.md` rakho. In artifacts ko real run/source se produce karo, fabricated screenshot ya results kabhi nahi. Har participating owner ke module-level case evidence ko attach karo. Capture unavailable ho toh reason. Secrets, real PII aur test credentials redact karo. One pytest node ke multiple assertions ko individually `PASS`, `FAIL` ya `NOT_RUN` record karo. Retry se distinct case count mat badhao. Har attempt, original failed assertion aur evidenced repair revision retain karo. Unexplained flaky pass unresolved rahe aur release accounting mein failed rahe.

Inventory se required cases ka denominator execution se pehle freeze karo aur changes source evidence se document karo. `required = passed + failed + not-run`; skipped/uncollected/blocked cases `not-run` mein gino, collection/setup errors ko affected cases se map karo. `executed = passed + failed`. Report execution coverage `executed / required`, executed pass rate `passed / executed`, verified coverage `passed / required`. Zero denominator undefined + reason. Unknown route/source ho toh whole-scope coverage claim nahi. Mock test, collection-only aur source-only result integrated pass nahi.

Final se pehle current unit ki full fresh inventory karo, unchanged/nested states bhi. Frontend route source se start karo, sirf existing Selenium folders ko coverage inventory mat samjho. Missing route/test/locator, duplicate case ID aur stale mapping ko open rakho. Har defect ka pattern current unit mein search karo. Safe in-scope fixes, failing case aur affected regressions repeat karo. Required runtime missing ho toh `DEFERRED_TO_HOST_RUNTIME` + exact missing prerequisite/host command do. Browser available ho par backend unavailable ho toh available independent `UI_BEHAVIOR` / `CONTROLLED_FAULT` cases actual run karo aur `REAL_INTEGRATED` cases open rakho. Mock result ko real mode mein upgrade mat karo. Source readiness, actual execution aur production/integrated readiness alag rakho. Backend Rule 27 ka independently run Python API E2E server enforcement verify karta hai, Selenium UI pass uska substitute nahi. API E2E is task mein explicitly authorized na ho toh uski status `NOT_VERIFIED` rakho, claim mat karo. Gate 14 ke liye source and runtime assessment purpose separately state karo. Incomplete unit par X mat badhao aur next unit ka question mat poochho.

Chat mein all inventory/case rows aur before/after evidence Markdown table mein do, N/A reason ke saath. Expected cases, pass/fail/not-run, actual commands, revisions, frontend/backend paths, test DB category, defects, cleanup and remaining risks likho.

**X/Y submodules finished.**

**Unit N (`actual frontend path` + `actual backend path`) — Kaam poora hua / Kaam abhi adhoora hai**

| Case ID | Route / action / state | Required mode | Pehle | Fix / retest | Actual evidence | Ab |
|---|---|---|---|---|---|---|
| Actual ID | Actual case | Actual mode | Actual status | Actual result | Pytest node + run evidence | Actual status |

Current complete aur next pending ho toh full report ke baad exact pending unit ID/path save karke last line mein ye question poochho aur ruk jao.

Kya main **Unit <agla ID> (`<agla exact path>`)** ke Selenium tests bana kar verify karun?

Explicit `haan`, `NEXT` ya same unit ke start instruction ke baad hi next unit. Applicable cross-domain journey ka ek initiating owner, actual route/role/step assertions and final persisted state ledger mein map karo. Browser navigation across domains permitted hai, sibling suite imports ya next-unit audit/repair nahi. Contract unverified ho toh journey invent mat karo. All units complete ho jaayein toh recorded source/tracker/evidence ka final read-only scope reconciliation karo. Stale proof ho toh affected unit reopen, count correct aur us unit ke new work se pehle approval lo. Final reconciliation ke baad next question nahi.

## 6. Quick checklist

`[x]` sirf actual evidence ke baad. N/A ke saath reason, unavailable case unchecked. Checkbox viewer ke hisaab se clickable ho sakta hai. Detailed case ledger aur chat table mandatory hain.

- [ ] Correct frontend unit → backend owner → Selenium suite mapping verified.
- [ ] Shared/client-only UI ownership documented aur no fabricated backend module.
- [ ] Dedicated test DB target and run-owned teardown verified before writes.
- [ ] Every route/control/action/state and contract-backed workflow inventoried.
- [ ] All required cases, applicable role/tenant and browser/viewport variants mapped before execution.
- [ ] Each case has role, tenant, expected result, mode and source evidence.
- [ ] Real backend, safe isolated test DB and synthetic records verified.
- [ ] `data-testid` locators and owner-local helper isolation verified.
- [ ] Pytest collection and actual execution recorded separately.
- [ ] Required `REAL_INTEGRATED` cases run with mocks off and persisted result verified after reload.
- [ ] Auth, cross-tenant/branch denial and no-change on rejection verified.
- [ ] Failure cases fixed within authorized scope and retested.
- [ ] Inventory, ledger, collected nodes, JUnit, sanitized artifacts and per-case evidence reconciled.
- [ ] Required, passed, failed, not-run and all three coverage metrics reported.
- [ ] Source, UI/fault, real integrated and independent API E2E evidence levels separate.
- [ ] X/Y accurate, unresolved cases open and next-unit approval respected.

[END — SELENIUM ONE SUBMODULE]
