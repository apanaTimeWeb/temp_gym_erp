# gyms-directory — Forbidden Violations

## 1. Sibling Sub-Module Isolation Violations (P0 Architecture Failure)
- Importing from `gyms-detail` or sibling superadmin domains.

## 2. Shared Folder & DRY Violations (P0 Architecture Failure)
- Creating `common/`, `shared/`, or barrel `index.ts` files (`Rule 84`).

## 3. Multi-Tenancy & Security Violations (P0 Security Failure)
- Storing plaintext Aadhaar or exposing `aadhaar_encrypted` in responses (`Rule 53`).
- Allowing unvalidated `db_name` identifiers or skipping `Rule 39` state-machine checks.
- Omitting `@Roles(UserRole.SUPERADMIN)` or `X-Stub-Response: true` on stubs (`Rule 81`).
