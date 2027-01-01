# Forbidden Patterns for `admin-settings/settings-management`

1. **No Generic 2FA Writes:** `general.twoFactorAuth` is strictly read-only. Never accept it in `GeneralSettingsUpdateDto`, never overwrite it in `updateSettings`, and never invent `/2fa/status`, `/enable`, `/disable`, or `/verify` endpoints without a frozen contract.
2. **No Plaintext Secrets:** Never persist raw `apiKey` or `razorpayWebhookSecret` in `tenant_settings`, `audit_logs`, `events_outbox`, `idempotency_keys`, Redis cache, logs, or `?format=rag`.
3. **No Secret Clobbering by Mask:** Never encrypt or overwrite stored ciphertext with echoed `••••••••...` placeholders.
4. **No Cross-DB Physical Joins or FKs:** Never join `TENANT_DB.tenant_role_permission_overrides` directly with `MASTER_DB.platform_roles` in one SQL statement or run cross-DB transactions.
5. **No Sibling Table Writes:** `tenant_role_permission_overrides` is strictly read-only here; mutations belong to `admin-security/security-permissions-management`.
6. **No Client-Controlled Tenant ID:** Never accept `gymId` or `branchId` from request headers, query params, or JSON body.
7. **No Fake Defaults on DB Error:** Never swallow query/write exceptions into default settings or empty arrays.
8. **No SSRF / Unsafe URLs:** Never allow `http://`, embedded userinfo, control chars, `localhost`, metadata IPs, or private IP literals in `appStoreLink`, `playStoreLink`, or `webhookUrl`.
9. **No Relative Imports, Barrels, `any`, `console`, or `process.env`.**
10. **No Pre-Commit Cache Invalidation:** `redisCache.delMany` runs exclusively inside `UnitOfWork` `onAfterCommit`.
