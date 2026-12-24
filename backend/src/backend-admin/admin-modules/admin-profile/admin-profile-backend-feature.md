# Domain Feature Doc: `admin-profile`
- **Module:** `AdminProfileModule` (pure aggregator mounted in `BackendAdminModule`).
- **Mounted (1/1 COMPLETE):**
  - `profile-overview` (`ProfileOverviewModule` — self-service profile read/update, scrypt password rotation with other-session revocation, Rule 103 idempotency, transactional outbox + redacted audit, masked `?format=rag`)
- **Pending:** NONE (`1/1` complete).
