# `system-ops-infrastructure` — Forbidden Rules

1. **NO fake cluster/CPU/disk/uptime metrics (`Rule 113`):** Return `null` for unsupported OS probes (`cpuPercent` on Windows, `diskPercent` without volume agent) and `[]` for `/uptime-history` when no TSDB is connected.
2. **NO leaking `events_outbox.last_error` or secrets (`Rule 52`, `Rule 117`):** Only project `event_name`, `occurred_at`, and `status` in `/api-health` incidents.
3. **NO duplicating Unit 28 routes (`Rule 0A.1`):** Do not mount `/redis`, `/tenants`, `/redis/flush-global`, or `/redis/flush-tenant` here.
4. **NO sibling imports, sibling writes, or module `exports:` (`Rule 0A.2`, `Rule 38`):** `SystemOpsInfrastructureModule` declares zero `exports:`.
