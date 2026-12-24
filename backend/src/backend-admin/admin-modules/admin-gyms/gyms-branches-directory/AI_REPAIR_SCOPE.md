# AI Repair Scope & Boundary Contract: `gyms-branches-directory`

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/**`
- Strictly prohibited from creating or modifying files outside this folder during isolated sub-module repair.

## 2. Consumed Core Contracts (6 / 7 Budget)
Declared in `contracts/required-core-contracts.json`:
1. `ApiResponse` (universal discriminated union envelope + `@RagResponse`)
2. `TenantContext` (`TenantContextService` + `BaseTenantEntity` + `TIMEOUT_CONFIG`)
3. `TenantDataSourceManagerService` (Layer-1 DB-per-tenant connection routing)
4. `PinoLogger` (structured correlation logging via NestJS `Logger` / `nestjs-pino`)
5. `AuthGuard` (`JwtAuthGuard`, `RolesGuard`, `UserRole`, `@Roles`, `@CurrentUser`)
6. `RateLimitGuard` (`RATE_LIMIT_TIERS`, `@RateLimitTier`)

## 3. Host Verification Commands (`Rule 113`)
- Unit & contract tests: `npm test -- src/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/`
- Type check: `npm run type-check`
- Lint & boundaries: `npm run lint`
- SQL/entity/migration parity: `npm run test:sql-parity`
- UTF-8 / mojibake check: `npm run test:encoding`
- 8-state mock catalog: `branches-directory-tests/fixtures/admin-gyms-branches-directory-mock-scenarios.ts`

## 4. Rule 19 Web-Backed Selenium Handoff
- Handoff format: Workspace combined tree (same repository root).
- Backend source path: `backend/src/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/`
- Selenium suite path: `backend/backend-selenium/backend-admin-selenium/admin-modules/admin-gyms/gyms-branches-directory/`
- API E2E suite path: `backend/backend-e2e/backend-admin-e2e/admin-modules/admin-gyms/gyms-branches-directory/`
- Runner config: `backend/backend-selenium/pytest.ini` (owner-isolated per-process `--import-mode=prepend`).
- Discovery command: `python -m pytest -c "backend/backend-selenium/pytest.ini" --collect-only -q "backend/backend-selenium/backend-admin-selenium/admin-modules/admin-gyms/gyms-branches-directory"`
- Execute command: `python -m pytest -c "backend/backend-selenium/pytest.ini" "backend/backend-selenium/backend-admin-selenium/admin-modules/admin-gyms/gyms-branches-directory" --junitxml="selenium-test-report/gyms-branches-directory/junit-results.xml"`
- Runtime execution status: `DEFERRED_TO_HOST_RUNTIME` (requires live PostgreSQL + Redis + running NestJS + Next.js + ChromeDriver).
