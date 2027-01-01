# superadmin-team — Master Domain Forbidden Directives

1. **NO sibling imports into `backend-auth`** (`users`/`auth_user_tenant_memberships` read via local parameterized SQL).
2. **NO auto-seeding fake admin users** (`Rule 0G-B` — catalog seed only creates roles & permissions).
3. **NO duplicate alert names** in `PATCH /api/v1/superadmin/team/alerts`.
4. **NO exposing password hashes or MFA secrets** in team listings.
5. **NO omitting `@Roles(UserRole.SUPERADMIN)`.**
