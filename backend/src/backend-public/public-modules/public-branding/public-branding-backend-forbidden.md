# Domain Forbidden Rules — `public-branding`

1. Never execute raw SQL inside controllers (Rule 0A.2, 34).
2. Never emit synthetic `Date.now()` `requestId` (Rule 11).
3. Never return unvalidated `javascript:`/`data:` `logoUrl` strings.
4. Never expose unverified or deleted/suspended gym domains.
5. Never expose internal `gymId` in `?format=rag` output (Rule 117).
