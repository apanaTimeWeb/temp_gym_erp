# admin — API E2E Test Forbidden Patterns (`Rule 112`)

## FORBIDDEN-1: Mocking the Database or HTTP Transport
Do not mock PostgreSQL, TypeORM repositories, or HTTP responses in `backend-admin-e2e/`. Tests must hit the live NestJS server and an isolated disposable test tenant database (`Rule 43`).

## FORBIDDEN-2: Cross-Submodule Imports or Shared Helpers
Do not create `backend-admin-e2e/helpers/` or import fixtures/helpers from sibling sub-modules (`Rule 112` §3–4). Duplicate `snake_case` helpers locally inside each sub-module folder.

## FORBIDDEN-3: Raw Client Tenant Header Spoofing
Do not rely on `x-tenant-id` headers for authorization (`Rule 0G`, `Rule 43`). Authenticate via JWT whose verified claims own the test tenant.

## FORBIDDEN-4: Hardcoded Numeric HTTP Status Codes
Do not assert `== 200`, `== 400`, `== 401`, `== 403`, or `== 404` (`Rule 9`). Always import and use `from http import HTTPStatus`.
