# login-credentials-and-demo-access — API & Event Contract

- **Endpoint:** `POST /api/v1/auth/login` (`@Public()`, `PUBLIC_AUTH`, `TIER_2_STANDARD_CRUD`)
- **Request:** `{ email, password }`
- **Success (`200`):** `{ success: true, message, data: { accessToken, refreshToken, user }, requestId }`
- **Events:** `AUTH.SESSION.CREATED` (`events_outbox`)
- **Tables Owned:** `MASTER_DB.users`, `MASTER_DB.auth_user_tenant_memberships`
