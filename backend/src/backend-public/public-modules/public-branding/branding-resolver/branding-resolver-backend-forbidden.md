# Submodule Forbidden Rules — `branding-resolver`

1. Raw SQL in controllers forbidden (Rule 0A.2, 34).
2. Synthetic `Date.now()` `requestId` forbidden (Rule 11).
3. Unsafe `logoUrl` protocols (`javascript:`, `data:`, `//evil`) forbidden.
4. Returning unverified or inactive/deleted gym domains forbidden.
5. Exposing `gymId` in `?format=rag` markdown forbidden (Rule 117).
