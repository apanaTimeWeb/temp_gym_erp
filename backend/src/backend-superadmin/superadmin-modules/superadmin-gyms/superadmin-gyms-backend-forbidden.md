# superadmin-gyms — Master Domain Forbidden Directives

1. **NO sibling imports (`Rule 0A.2`):** `gyms-detail` MUST use local parameterized SQL rather than importing `gyms-directory` repositories/entities.
2. **NO skipping Rule 39 state machine validation** on provisioning transitions.
3. **NO returning `aadhaar_encrypted`** in API responses or logs (`Rule 53`).
4. **NO unlabelled stubs (`Rule 81`):** `export` and `impersonate` MUST emit `X-Stub-Response: true` until Wave 2D/ledger integration.
5. **NO omitting `@Roles(UserRole.SUPERADMIN)` (`Rule 83`).**
