# `system-ops-cache-management` — Forbidden Rules

1. **NO `FLUSHALL` or `FLUSHDB` (`Rule 106`):** Always use bounded `SCAN` + `UNLINK` scoped strictly to `cache:` so locks, rate limits, BullMQ queues, and Redis Streams stay intact.
2. **NO fake Redis metrics or fake flush success (`Rule 113`):** Offline Redis MUST report `DISCONNECTED` zeros on `GET /redis` and throw `503` on flush mutations without writing fake audit/outbox entries.
3. **NO wildcard injection via `tenantIds` (`Rule 17`):** Validate UUIDs via DTO and confirm existence in `MASTER_DB.platform_gyms` before scanning `cache:*:{tenantId}:*`.
4. **NO sibling imports, sibling writes, or module `exports:` (`Rule 0A.2`, `Rule 38`):** `SystemOpsCacheManagementModule` declares zero `exports:`; `platform_gyms` is strictly read-only.
5. **NO mounting Unit 29 routes (`Rule 0A.1`):** Do not mount `GET /infrastructure`, `GET /infrastructure/uptime-history`, or `GET /infrastructure/api-health` here.
6. **NO credential or raw key leaks (`Rule 52`, `Rule 117`):** Never expose Redis URLs, passwords, or cached business payloads in responses, audit logs, or RAG markdown.
