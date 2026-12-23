# auth-session — Master Domain Forbidden Directives

1. **NO sibling imports (`Rule 0A.2`):** `session-status-refresh-and-restore` and `session-ghost-restoration` remain strictly isolated.
2. **NO skipping reuse-detection revocation (`Rule 52`):** Any reused rotated refresh token MUST immediately revoke the device session and emit `AUTH.REFRESH.REUSE_DETECTED`.
3. **NO raw refresh tokens stored in PostgreSQL (`Rule 52`):** Only SHA-256 digests (`token_hash`).
4. **NO re-enabling `/auth/set-cookie` (`410 Gone` permanent retirement).**
5. **NO unlabelled stub responses (`Rule 81`):** `exit-ghost-login` MUST emit `X-Stub-Response: true` until Wave 2 audit lands.
