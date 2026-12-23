# platform-configuration-white-labeling-settings — API Contract

| Method | Path | Auth | Idempotency | Query / Body | Response (`data`) | Errors |
| --- | --- | --- | --- | --- | --- | --- |
| `GET` | `/api/v1/superadmin/white-labeling/domains` | `SUPERADMIN` | No | `?search=&status=all\|pending\|active\|failed&format=rag` | `WhiteLabelDomainWire[]` | `400`, `401`, `403` |
| `PATCH` | `/api/v1/superadmin/white-labeling/domains/:id/status` | `SUPERADMIN` | Required (`UUIDv4`) | `{ status: 'pending' \| 'active' \| 'failed' }` | `WhiteLabelDomainWire` | `400`, `401`, `403`, `404`, `409` |
