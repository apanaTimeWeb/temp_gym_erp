# gyms-directory — Forbidden Violations

## 1. Sibling Sub-Module Isolation Violations (P0 Architecture Failure)
- Importing from `gyms-detail` or sibling superadmin domains (`Rule 0A.1` / `Rule 38`), or adding `exports:` on `GymsDirectoryModule` / `SuperadminGymsModule`.

## 2. Shared Folder & DRY Violations (P0 Architecture Failure)
- Creating `common/`, `shared/`, or barrel `index.ts` files (`Rule 84`).

## 3. Multi-Tenancy & Security Violations (P0 Security Failure)
- Storing plaintext Aadhaar or exposing `aadhaar_encrypted` in API responses, audit logs, idempotency hashes, or RAG output (`Rule 53` / `Rule 117`).
- Allowing unvalidated `db_name` identifiers, unescaped `ILIKE` wildcards (`Rule 92`), or skipping `Rule 39` provisioning state-machine checks.
- Omitting `@Roles(UserRole.SUPERADMIN)`, `@CurrentUser()` `401` guards, or `X-Stub-Response: true` on `Rule 81` stubs (`export`, `impersonate`).

## 4. Fake Delivery & Data Integrity Violations (P0 Contract Failure)
- Returning fake CSV download URLs, fake ghost-login JWTs, or claiming SMTP delivery completed instead of queueing `SUPERADMIN.GYM.OWNER_EMAIL_REQUESTED` via outbox (`Rule 81` / `Rule 113`).
- Logging raw owner email subjects or message bodies inside `audit_logs` or `platform_gym_lifecycle_events.note` (`Rule 30`).
- Emitting `null` on optional string fields (`city`, `state`, `address`, `postalCode`, `gstNumber`, `trialEndsAt`) that crash FE `TenantSchema` validation (`Rule 82A`).
