# Forbidden Actions — `referrals-rewards`

1. **No Sibling Imports (Rule 0A.2):** NEVER import from `reports-overview/` or any other sibling business module.
2. **No Cross-Module Writes (Rule 39A):** NEVER write directly to `TENANT_DB.members` or `TENANT_DB.referral_sources`; read-only same-DB joins only.
3. **No Invented Reward Amounts (Rule 109):** NEVER hardcode a magic payout amount (`50000`, etc.) in production create logic; respect DTO input or DB default `0` until a reward-policy table/contract exists.
4. **No Unmasked PII in RAG/Logs (Rule 117):** NEVER emit raw `refereePhone` in `?format=rag` markdown, structured logs, or audit metadata; keep JSON wire `refereePhone` strictly for authorized MANAGER table actions (`wa.me` / enroll link).
5. **No Double Claim or Non-Atomic Reward Payout (Rules 41, 103):** NEVER update `reward_status = 'CLAIMED'` without `Idempotency-Key`, `pessimistic_write` lock, conditional `UPDATE` checking `status = 'JOINED'` + `reward_status = 'PENDING'`, and expiry guard.
6. **No Silent DB Fallbacks (Gate 1.03):** NEVER return `[]` or `0` KPIs when PostgreSQL fails; always throw `ReferralQueryFailedException`.
7. **No Barrel Files or `.forRoot()` (Rules 0E, 84):** NEVER add `index.ts` re-exports or global DB/Redis bootstrap inside this module.
