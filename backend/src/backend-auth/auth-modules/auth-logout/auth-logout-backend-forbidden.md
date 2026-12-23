# auth-logout — Master Domain Forbidden Directives

1. **NO sibling imports (`Rule 0A.2`):** Do not import `auth-session` entities/repos/services.
2. **NO duplicate migrations or entities for session tables (`Rule 39A`).**
3. **NO trusting unverified JWT payloads:** Always verify cryptographic signature (`JwtService.verifyAsync`).
4. **NO removing `@Idempotent()` UUIDv4 guard (`Rule 103`).**
5. **NO omitting `auth_push_devices` deactivation or `events_outbox` emission on active revocation (`Rule 8A.1`, `Rule 52`).**
